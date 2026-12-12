use cookie_store::{Cookie, CookieExpiration, CookieStore as Store};
use reqwest::cookie::CookieStore;
use reqwest::header::HeaderValue;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use url::Url;

#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
use keyring::{credential::CredentialPersistence, Entry};

const PERSISTENCE_VERSION: u16 = 2;
const MAX_COOKIE_HEADER_BYTES: usize = 16 * 1024;
const MAX_PERSISTED_LIFETIME_MS: u64 = 12 * 60 * 60 * 1_000;
#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
const SESSION_KEYRING_SERVICE: &str = "io.github.omniareader.reader.sync-session";

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub(crate) enum SessionPersistenceMode {
    Protected,
    SessionOnly,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SessionPersistenceStatus {
    pub(crate) persistence_mode: SessionPersistenceMode,
    pub(crate) persistence_version: Option<u16>,
    pub(crate) restart_requires_reauthentication: bool,
}

#[derive(Debug)]
pub(crate) struct SessionPersistenceError;

pub(crate) trait ProtectedSessionStore: Send + Sync {
    fn is_os_protected(&self) -> bool;
    fn load(&self) -> Result<Option<Vec<u8>>, SessionPersistenceError>;
    fn store(&self, value: &[u8]) -> Result<(), SessionPersistenceError>;
    fn clear(&self) -> Result<(), SessionPersistenceError>;
}

#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
struct OsProtectedSessionStore {
    entry: Entry,
    persists_until_delete: bool,
}

#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
impl OsProtectedSessionStore {
    fn for_origin(origin: &Url) -> Result<Self, SessionPersistenceError> {
        let persists_until_delete = matches!(
            keyring::default::default_credential_builder().persistence(),
            CredentialPersistence::UntilDelete
        );
        let entry = Entry::new(
            SESSION_KEYRING_SERVICE,
            &origin.origin().ascii_serialization(),
        )
        .map_err(|_| SessionPersistenceError)?;
        Ok(Self {
            entry,
            persists_until_delete,
        })
    }
}

#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
impl ProtectedSessionStore for OsProtectedSessionStore {
    fn is_os_protected(&self) -> bool {
        self.persists_until_delete
    }

    fn load(&self) -> Result<Option<Vec<u8>>, SessionPersistenceError> {
        match self.entry.get_secret() {
            Ok(value) => Ok(Some(value)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err(SessionPersistenceError),
        }
    }

    fn store(&self, value: &[u8]) -> Result<(), SessionPersistenceError> {
        self.entry
            .set_secret(value)
            .map_err(|_| SessionPersistenceError)
    }

    fn clear(&self) -> Result<(), SessionPersistenceError> {
        match self.entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(_) => Err(SessionPersistenceError),
        }
    }
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct PersistedSession {
    version: u16,
    gateway_origin: String,
    cookies: Vec<PersistedCookie>,
    created_at_ms: u64,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct PersistedCookie {
    pair: String,
    path: String,
    expires_at_ms: u64,
}

// Snapshot the same store reqwest uses for requests. An outgoing Cookie header
// has already lost Max-Age, Expires and the distinction between persistent and
// session cookies. A second parser would also race concurrent responses.
#[derive(Default)]
pub(crate) struct SessionJar {
    store: Mutex<Store>,
    protected: bool,
}

fn gateway_cookie_path(path: &str) -> bool {
    matches!(path, "/" | "/api/sync/github" | "/api/sync/mega")
}

impl CookieStore for SessionJar {
    fn set_cookies(&self, headers: &mut dyn Iterator<Item = &HeaderValue>, url: &Url) {
        self.receive(headers, url, SystemTime::now());
    }

    fn cookies(&self, url: &Url) -> Option<HeaderValue> {
        let jar = self.store.lock().ok()?;
        let pairs = jar
            .get_request_values(url)
            .map(|(name, value)| format!("{name}={value}"))
            .collect::<Vec<_>>();
        if pairs.is_empty() {
            return None;
        }
        let mut header = HeaderValue::from_str(&pairs.join("; ")).ok()?;
        header.set_sensitive(true);
        Some(header)
    }
}

impl SessionJar {
    pub(crate) fn empty_like(&self) -> Arc<Self> {
        Arc::new(Self {
            protected: self.protected,
            ..Default::default()
        })
    }

    fn receive(&self, headers: &mut dyn Iterator<Item = &HeaderValue>, url: &Url, now: SystemTime) {
        let Ok(mut jar) = self.store.lock() else {
            return;
        };
        let limit = now + Duration::from_millis(MAX_PERSISTED_LIFETIME_MS);
        for header in headers.filter_map(|header| header.to_str().ok()) {
            let Ok(mut cookie) = Cookie::parse(header, url) else {
                continue;
            };
            // Apply the ceiling once at receipt, independently for each cookie.
            // A later snapshot cannot renew a deadline or erase a fresh login.
            if self.protected {
                if let CookieExpiration::AtUtc(deadline) = &mut cookie.expires {
                    *deadline = (*deadline).min(limit.into());
                }
            }
            let _ = jar.insert(cookie.into_owned(), url);
        }
    }

    #[cfg(test)]
    pub(crate) fn add_cookie_str(&self, value: &str, origin: &Url) {
        let header = HeaderValue::from_str(value).unwrap();
        self.set_cookies(&mut std::iter::once(&header), origin);
    }

    fn snapshot(
        &self,
        origin: &Url,
        now_ms: u64,
    ) -> Result<Vec<PersistedCookie>, SessionPersistenceError> {
        let jar = self.store.lock().map_err(|_| SessionPersistenceError)?;
        let mut cookies = Vec::new();
        let mut request_url = origin.clone();
        for cookie in jar.iter_unexpired() {
            if !gateway_cookie_path(&cookie.path) {
                continue;
            }
            request_url.set_path(&cookie.path);
            if !cookie.matches(&request_url) {
                continue;
            }
            let CookieExpiration::AtUtc(deadline) = cookie.expires else {
                continue;
            };
            let millis = u64::try_from(deadline.unix_timestamp_nanos() / 1_000_000)
                .map_err(|_| SessionPersistenceError)?;
            let expires_at_ms = millis.min(now_ms.saturating_add(MAX_PERSISTED_LIFETIME_MS));
            if expires_at_ms > now_ms {
                cookies.push(PersistedCookie {
                    pair: format!("{}={}", cookie.name(), cookie.value()),
                    path: cookie.path.to_string(),
                    expires_at_ms,
                });
            }
        }
        Ok(cookies)
    }
}

enum Persistence {
    Protected {
        store: Arc<dyn ProtectedSessionStore>,
    },
    SessionOnly,
}

struct SessionState {
    jar: Arc<SessionJar>,
    persistence: Persistence,
}

pub(crate) struct SyncSession {
    origin: Url,
    state: Mutex<SessionState>,
}

impl SyncSession {
    #[cfg(test)]
    pub(crate) fn for_origin(origin: Url, _now_ms: u64) -> Self {
        Self::session_only(origin)
    }

    #[cfg(all(
        not(test),
        any(target_os = "linux", target_os = "macos", target_os = "windows")
    ))]
    pub(crate) fn for_origin(origin: Url, now_ms: u64) -> Self {
        if let Ok(store) = OsProtectedSessionStore::for_origin(&origin) {
            return Self::with_protected_store(origin, Arc::new(store), now_ms);
        }
        Self::session_only(origin)
    }

    #[cfg(all(
        not(test),
        not(any(target_os = "linux", target_os = "macos", target_os = "windows"))
    ))]
    pub(crate) fn for_origin(origin: Url, _now_ms: u64) -> Self {
        Self::session_only(origin)
    }

    pub(crate) fn session_only(origin: Url) -> Self {
        Self {
            origin,
            state: Mutex::new(SessionState {
                jar: Arc::new(SessionJar::default()),
                persistence: Persistence::SessionOnly,
            }),
        }
    }

    pub(crate) fn with_protected_store(
        origin: Url,
        store: Arc<dyn ProtectedSessionStore>,
        now_ms: u64,
    ) -> Self {
        if !store.is_os_protected() {
            return Self::session_only(origin);
        }
        let mut state = SessionState {
            jar: Arc::new(SessionJar {
                protected: true,
                ..Default::default()
            }),
            persistence: Persistence::Protected {
                store: store.clone(),
            },
        };
        match store.load() {
            Ok(value) => {
                if restore(value, &origin, now_ms, &mut state).is_err() && store.clear().is_err() {
                    fail_closed(&mut state);
                }
            }
            Err(_) => fail_closed(&mut state),
        }
        Self {
            origin,
            state: Mutex::new(state),
        }
    }

    pub(crate) fn jar(&self) -> Result<Arc<SessionJar>, SessionPersistenceError> {
        Ok(self.lock()?.jar.clone())
    }

    pub(crate) fn detach_provider(
        &self,
        path: &str,
        replacement: Arc<SessionJar>,
    ) -> Result<(), SessionPersistenceError> {
        let mut state = self.lock()?;
        // The outstanding DELETE and any older requests keep the detached
        // jar. Their Set-Cookie responses must not resurrect this provider.
        {
            let old = state
                .jar
                .store
                .lock()
                .map_err(|_| SessionPersistenceError)?;
            let mut retained = replacement
                .store
                .lock()
                .map_err(|_| SessionPersistenceError)?;
            for cookie in old.iter_unexpired() {
                if cookie.path.matches(&self.origin)
                    || &*cookie.path == path
                    || cookie
                        .path
                        .strip_prefix(path)
                        .is_some_and(|tail| tail.starts_with('/'))
                {
                    continue;
                }
                retained
                    .insert(cookie.clone(), &self.origin)
                    .map_err(|_| SessionPersistenceError)?;
            }
        }
        state.jar = replacement;
        Ok(())
    }

    pub(crate) fn status(&self) -> Result<SessionPersistenceStatus, SessionPersistenceError> {
        let state = self.lock()?;
        Ok(match state.persistence {
            Persistence::Protected { .. } => SessionPersistenceStatus {
                persistence_mode: SessionPersistenceMode::Protected,
                persistence_version: Some(PERSISTENCE_VERSION),
                restart_requires_reauthentication: false,
            },
            Persistence::SessionOnly => SessionPersistenceStatus {
                persistence_mode: SessionPersistenceMode::SessionOnly,
                persistence_version: None,
                restart_requires_reauthentication: true,
            },
        })
    }

    pub(crate) fn persist(&self, now_ms: u64) -> Result<(), SessionPersistenceError> {
        let mut state = self.lock()?;
        let Persistence::Protected { store } = &state.persistence else {
            return Ok(());
        };
        let result = state
            .jar
            .snapshot(&self.origin, now_ms)
            .and_then(|cookies| {
                if cookies.is_empty() {
                    // A session-only cookie must remain usable in this process.
                    return store.clear();
                }
                validate_cookies(&cookies, now_ms)?;
                let record = PersistedSession {
                    version: PERSISTENCE_VERSION,
                    gateway_origin: self.origin.origin().ascii_serialization(),
                    created_at_ms: now_ms,
                    cookies,
                };
                let encoded = serde_json::to_vec(&record).map_err(|_| SessionPersistenceError)?;
                store.store(&encoded)
            });
        if result.is_err() {
            // A failed rotation must not leave the previous credential
            // available on restart when the store can still delete it.
            let _ = store.clear();
            fail_closed(&mut state);
        }
        result
    }

    pub(crate) fn drop_process_authority(&self) -> Result<(), SessionPersistenceError> {
        self.lock()?.jar = Arc::new(SessionJar::default());
        Ok(())
    }

    fn lock(&self) -> Result<MutexGuard<'_, SessionState>, SessionPersistenceError> {
        self.state.lock().map_err(|_| SessionPersistenceError)
    }
}

fn restore(
    value: Option<Vec<u8>>,
    origin: &Url,
    now_ms: u64,
    state: &mut SessionState,
) -> Result<(), SessionPersistenceError> {
    let Some(value) = value else {
        return Ok(());
    };
    let record: PersistedSession =
        serde_json::from_slice(&value).map_err(|_| SessionPersistenceError)?;
    if record.version != PERSISTENCE_VERSION
        || record.gateway_origin != origin.origin().ascii_serialization()
        || record.created_at_ms > now_ms
    {
        return Err(SessionPersistenceError);
    }
    validate_cookies(&record.cookies, record.created_at_ms)?;
    // Build off to the side so one malformed cookie cannot restore a partial
    // session. Absolute deadlines are never extended by another restart.
    let mut jar = Store::default();
    for stored in record.cookies {
        if stored.expires_at_ms <= now_ms {
            continue;
        }
        let mut cookie = Cookie::parse(
            format!(
                "{}; Path={}; Secure; HttpOnly; SameSite=Lax",
                stored.pair, stored.path
            ),
            origin,
        )
        .map_err(|_| SessionPersistenceError)?;
        let deadline = UNIX_EPOCH + Duration::from_millis(stored.expires_at_ms);
        cookie.expires = CookieExpiration::AtUtc(deadline.into());
        jar.insert(cookie.into_owned(), origin)
            .map_err(|_| SessionPersistenceError)?;
    }
    if jar.iter_unexpired().next().is_none() {
        return Err(SessionPersistenceError);
    }
    state.jar = Arc::new(SessionJar {
        store: Mutex::new(jar),
        protected: true,
    });
    Ok(())
}

fn validate_cookies(
    cookies: &[PersistedCookie],
    created_at_ms: u64,
) -> Result<(), SessionPersistenceError> {
    let mut names = std::collections::HashSet::new();
    let mut size = 0;
    for cookie in cookies {
        let Some((name, _)) = cookie.pair.split_once('=') else {
            return Err(SessionPersistenceError);
        };
        size += cookie.pair.len() + 2;
        if size > MAX_COOKIE_HEADER_BYTES + 2
            || name.is_empty()
            || !gateway_cookie_path(&cookie.path)
            || !names.insert((&cookie.path, name))
            || !name
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
            || !cookie.pair.is_ascii()
            || cookie
                .pair
                .bytes()
                .any(|byte| byte < 0x20 || byte == 0x7f || byte == b';')
            || cookie.expires_at_ms <= created_at_ms
            || cookie.expires_at_ms - created_at_ms > MAX_PERSISTED_LIFETIME_MS
        {
            return Err(SessionPersistenceError);
        }
    }
    Ok(())
}

fn fail_closed(state: &mut SessionState) {
    state.jar = Arc::new(SessionJar::default());
    state.persistence = Persistence::SessionOnly;
}

#[cfg(test)]
#[path = "sync_session/tests.rs"]
mod tests;
