use super::*;
use std::sync::Mutex;

const COOKIE: &str = "omnia_git=secret-canary; Path=/; Secure; HttpOnly; Max-Age=3600";

#[derive(Default)]
struct MemoryProtectedStore {
    protected: bool,
    fail_load: bool,
    fail_store: bool,
    fail_clear: bool,
    value: Mutex<Option<Vec<u8>>>,
}

impl ProtectedSessionStore for MemoryProtectedStore {
    fn is_os_protected(&self) -> bool {
        self.protected
    }

    fn load(&self) -> Result<Option<Vec<u8>>, SessionPersistenceError> {
        if self.fail_load {
            return Err(SessionPersistenceError);
        }
        Ok(self
            .value
            .lock()
            .map_err(|_| SessionPersistenceError)?
            .clone())
    }

    fn store(&self, value: &[u8]) -> Result<(), SessionPersistenceError> {
        if self.fail_store {
            return Err(SessionPersistenceError);
        }
        *self.value.lock().map_err(|_| SessionPersistenceError)? = Some(value.to_vec());
        Ok(())
    }

    fn clear(&self) -> Result<(), SessionPersistenceError> {
        if self.fail_clear {
            return Err(SessionPersistenceError);
        }
        *self.value.lock().map_err(|_| SessionPersistenceError)? = None;
        Ok(())
    }
}

#[test]
fn session_only_mode_discards_authority_across_restart() {
    let origin = Url::parse("https://sync.test").unwrap();
    let session = SyncSession::session_only(origin.clone());
    session.jar().unwrap().add_cookie_str(COOKIE, &origin);
    session.persist(clock_ms()).unwrap();
    assert!(cookie_header(&session, &origin).contains("secret-canary"));
    assert_eq!(
        session.status().unwrap(),
        SessionPersistenceStatus {
            persistence_mode: SessionPersistenceMode::SessionOnly,
            persistence_version: None,
            restart_requires_reauthentication: true,
        }
    );

    let restarted = SyncSession::session_only(origin.clone());
    assert_eq!(cookie_header(&restarted, &origin), "");
}

#[test]
fn proven_store_restores_only_the_exact_origin_and_version() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = Arc::new(MemoryProtectedStore {
        protected: true,
        ..Default::default()
    });
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    session.jar().unwrap().add_cookie_str(COOKIE, &origin);
    session.persist(clock_ms()).unwrap();
    assert_eq!(
        session.status().unwrap(),
        SessionPersistenceStatus {
            persistence_mode: SessionPersistenceMode::Protected,
            persistence_version: Some(PERSISTENCE_VERSION),
            restart_requires_reauthentication: false,
        }
    );

    let restarted = SyncSession::with_protected_store(origin.clone(), store, clock_ms() + 1_000);
    assert!(cookie_header(&restarted, &origin).contains("secret-canary"));
}

#[test]
fn unproven_or_unavailable_protection_downgrades_without_loading_authority() {
    let origin = Url::parse("https://sync.test").unwrap();
    let unproven = Arc::new(MemoryProtectedStore {
        protected: false,
        value: Mutex::new(Some(b"secret-canary".to_vec())),
        ..Default::default()
    });
    let session = SyncSession::with_protected_store(origin.clone(), unproven, clock_ms());
    assert_eq!(
        session.status().unwrap().persistence_mode,
        SessionPersistenceMode::SessionOnly
    );
    assert_eq!(cookie_header(&session, &origin), "");

    let unavailable = Arc::new(MemoryProtectedStore {
        protected: true,
        fail_load: true,
        value: Mutex::new(Some(b"secret-canary".to_vec())),
        ..Default::default()
    });
    let session = SyncSession::with_protected_store(origin.clone(), unavailable, clock_ms());
    assert_eq!(
        session.status().unwrap().persistence_mode,
        SessionPersistenceMode::SessionOnly
    );
    assert_eq!(cookie_header(&session, &origin), "");

    let uncleared = Arc::new(MemoryProtectedStore {
        protected: true,
        fail_clear: true,
        value: Mutex::new(Some(b"malformed-secret-canary".to_vec())),
        ..Default::default()
    });
    let session = SyncSession::with_protected_store(origin.clone(), uncleared, clock_ms());
    assert_eq!(
        session.status().unwrap().persistence_mode,
        SessionPersistenceMode::SessionOnly
    );
    assert_eq!(cookie_header(&session, &origin), "");
}

#[test]
fn protected_store_failure_clears_process_authority_and_downgrades() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = Arc::new(MemoryProtectedStore {
        protected: true,
        fail_store: true,
        ..Default::default()
    });
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    session.jar().unwrap().add_cookie_str(COOKIE, &origin);
    *store.value.lock().unwrap() = Some(b"previous authority".to_vec());

    assert!(session.persist(clock_ms()).is_err());
    assert!(store.load().unwrap().is_none());
    assert_eq!(cookie_header(&session, &origin), "");
    assert_eq!(
        session.status().unwrap().persistence_mode,
        SessionPersistenceMode::SessionOnly
    );
}

#[test]
fn malformed_or_expired_records_never_restore() {
    let origin = Url::parse("https://sync.test").unwrap();
    let now = clock_ms();
    let record = |version: u16, gateway: &str, expires_at_ms: u64| {
        serde_json::to_vec(&PersistedSession {
            version,
            gateway_origin: gateway.to_owned(),
            cookies: vec![PersistedCookie {
                path: "/".to_owned(),
                pair: "omnia_git=secret-canary".to_owned(),
                expires_at_ms,
            }],
            created_at_ms: now - 1_000,
        })
        .unwrap()
    };
    for value in [
        b"secret-canary".to_vec(),
        serde_json::to_vec(&serde_json::json!({
            "version": 1,
            "gatewayOrigin": "https://sync.test",
            "cookieHeader": "omnia_git=secret-canary",
            "createdAtMs": now - 1_000,
            "expiresAtMs": now + 60_000
        }))
        .unwrap(),
        record(PERSISTENCE_VERSION + 1, "https://sync.test", now + 5_000),
        record(PERSISTENCE_VERSION, "https://other.test", now + 5_000),
        record(PERSISTENCE_VERSION, "https://sync.test", now),
        record(
            PERSISTENCE_VERSION,
            "https://sync.test",
            now + MAX_PERSISTED_LIFETIME_MS,
        ),
    ] {
        let store = Arc::new(MemoryProtectedStore {
            protected: true,
            value: Mutex::new(Some(value)),
            ..Default::default()
        });
        let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
        assert_eq!(cookie_header(&session, &origin), "");
        assert_eq!(
            session.status().unwrap().persistence_mode,
            SessionPersistenceMode::Protected
        );
        assert!(store.value.lock().unwrap().is_none());
    }
}

#[cfg(any(target_os = "linux", target_os = "macos", target_os = "windows"))]
#[test]
fn selected_desktop_store_declares_until_delete_protection() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = OsProtectedSessionStore::for_origin(&origin).unwrap();
    assert!(store.is_os_protected());
}

fn cookie_header(session: &SyncSession, origin: &Url) -> String {
    session
        .jar()
        .unwrap()
        .cookies(origin)
        .and_then(|value| value.to_str().ok().map(str::to_owned))
        .unwrap_or_default()
}

fn protected_store() -> Arc<MemoryProtectedStore> {
    Arc::new(MemoryProtectedStore {
        protected: true,
        ..Default::default()
    })
}

fn clock_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64
}

#[test]
fn short_lived_cookie_does_not_return_after_restart() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    session.jar().unwrap().add_cookie_str(
        "short=one; Path=/; Secure; HttpOnly; Max-Age=5; Expires=Fri, 01 Jan 2100 00:00:00 GMT",
        &origin,
    );
    let now = clock_ms();
    session.persist(now).unwrap();
    assert_eq!(cookie_header(&session, &origin), "short=one");
    let restarted = SyncSession::with_protected_store(origin.clone(), store.clone(), now + 6000);
    assert_eq!(cookie_header(&restarted, &origin), "");
    assert!(store.load().unwrap().is_none());
}

#[test]
fn transient_cookie_is_never_promoted_to_protected_authority() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    session
        .jar()
        .unwrap()
        .add_cookie_str("temporary=one; Path=/; Secure", &origin);
    session.persist(clock_ms()).unwrap();
    assert_eq!(cookie_header(&session, &origin), "temporary=one");
    assert!(store.load().unwrap().is_none());
}

#[test]
fn restores_only_live_root_cookies_and_never_renews_a_sibling() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    let jar = session.jar().unwrap();
    for cookie in [
        "temporary=one; Path=/; Secure",
        "short=one; Path=/; Secure; Max-Age=5",
        "long=two; Path=/; Secure; Max-Age=600",
        "private=three; Path=/private; Secure; Max-Age=600",
    ] {
        jar.add_cookie_str(cookie, &origin);
    }
    let now = clock_ms();
    session.persist(now).unwrap();
    let read_deadline = || {
        let bytes = store.load().unwrap().unwrap();
        let record: PersistedSession = serde_json::from_slice(&bytes).unwrap();
        record
            .cookies
            .iter()
            .find(|c| c.pair == "long=two")
            .unwrap()
            .expires_at_ms
    };
    let deadline = read_deadline();
    let restarted = SyncSession::with_protected_store(origin.clone(), store.clone(), now + 6000);
    assert_eq!(cookie_header(&restarted, &origin), "long=two");
    restarted.persist(now + 7000).unwrap();
    assert_eq!(read_deadline(), deadline);
    let expired = SyncSession::with_protected_store(origin.clone(), store, deadline);
    assert_eq!(cookie_header(&expired, &origin), "");
}

#[test]
fn honors_absolute_expires_and_applies_twelve_hour_ceiling() {
    let origin = Url::parse("https://sync.test").unwrap();
    let expires = 4_102_444_800_000; // 2100-01-01 00:00:00 UTC
    for now in [expires - 60_000, clock_ms()] {
        let store = protected_store();
        let session = SyncSession::with_protected_store(origin.clone(), store.clone(), now);
        let header = HeaderValue::from_static(
            "long=two; Path=/; Secure; Expires=Fri, 01 Jan 2100 00:00:00 GMT",
        );
        session.jar().unwrap().receive(
            &mut std::iter::once(&header),
            &origin,
            UNIX_EPOCH + Duration::from_millis(now),
        );
        session.persist(now).unwrap();
        let deadline = expires.min(now + MAX_PERSISTED_LIFETIME_MS);
        let before = SyncSession::with_protected_store(origin.clone(), store.clone(), deadline - 1);
        assert_eq!(cookie_header(&before, &origin), "long=two");
        let expired = SyncSession::with_protected_store(origin.clone(), store, deadline);
        assert_eq!(cookie_header(&expired, &origin), "");
    }
}

#[test]
fn rotation_replaces_the_old_deadline_and_deletion_clears_the_record() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    let jar = session.jar().unwrap();
    jar.add_cookie_str("id=old; Path=/; Secure; Max-Age=600", &origin);
    session.persist(clock_ms()).unwrap();
    jar.add_cookie_str("id=new; Path=/; Secure; Max-Age=5", &origin);
    let now = clock_ms();
    session.persist(now).unwrap();
    let rotated = SyncSession::with_protected_store(origin.clone(), store.clone(), now);
    assert_eq!(cookie_header(&rotated, &origin), "id=new");
    let expired = SyncSession::with_protected_store(origin.clone(), store.clone(), now + 6000);
    assert_eq!(cookie_header(&expired, &origin), "");
    jar.add_cookie_str("id=again; Path=/; Secure; Max-Age=600", &origin);
    session.persist(clock_ms()).unwrap();
    assert!(store.load().unwrap().is_some());
    jar.add_cookie_str("id=; Path=/; Secure; Max-Age=0", &origin);
    session.persist(clock_ms()).unwrap();
    assert!(store.load().unwrap().is_none());
}

#[test]
fn rejects_partial_records_with_duplicate_names_or_injected_attributes() {
    let origin = Url::parse("https://sync.test").unwrap();
    let now = clock_ms();
    for invalid in [
        "first=duplicate",
        "other=x; Domain=invalid",
        "other=bad\r\n",
    ] {
        let store = protected_store();
        let record = PersistedSession {
            version: PERSISTENCE_VERSION,
            gateway_origin: origin.origin().ascii_serialization(),
            created_at_ms: now,
            cookies: ["first=one", invalid]
                .iter()
                .map(|pair| PersistedCookie {
                    path: "/".to_owned(),
                    pair: pair.to_string(),
                    expires_at_ms: now + 60_000,
                })
                .collect(),
        };
        store.store(&serde_json::to_vec(&record).unwrap()).unwrap();
        let session = SyncSession::with_protected_store(origin.clone(), store.clone(), now);
        assert_eq!(cookie_header(&session, &origin), "");
        assert!(store.load().unwrap().is_none());
    }
}

#[test]
fn restores_provider_paths_without_widening_or_cross_provider_leakage() {
    let origin = Url::parse("https://sync.test").unwrap();
    let github = origin.join("/api/sync/github/session").unwrap();
    let mega = origin.join("/api/sync/mega/session").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    let jar = session.jar().unwrap();
    jar.add_cookie_str(
        "id=git; Path=/api/sync/github; Max-Age=5; Secure; HttpOnly",
        &github,
    );
    jar.add_cookie_str(
        "id=mega; Path=/api/sync/mega; Max-Age=600; Secure; HttpOnly",
        &mega,
    );
    let now = clock_ms();
    session.persist(now).unwrap();
    let restored = SyncSession::with_protected_store(origin.clone(), store.clone(), now);
    assert_eq!(cookie_header(&restored, &github), "id=git");
    assert_eq!(cookie_header(&restored, &mega), "id=mega");
    assert_eq!(cookie_header(&restored, &origin), "");
    let expired = SyncSession::with_protected_store(origin.clone(), store, now + 6000);
    assert_eq!(cookie_header(&expired, &github), "");
    assert_eq!(cookie_header(&expired, &mega), "id=mega");
}

#[test]
fn protected_disconnect_is_durable_and_late_responses_cannot_restore_it() {
    let origin = Url::parse("https://sync.test").unwrap();
    let github = origin.join("/api/sync/github/session").unwrap();
    let mega = origin.join("/api/sync/mega/session").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    let jar = session.jar().unwrap();
    jar.add_cookie_str(
        "id=git; Path=/api/sync/github; Max-Age=600; Secure",
        &github,
    );
    jar.add_cookie_str("id=mega; Path=/api/sync/mega; Max-Age=600; Secure", &mega);
    session.persist(clock_ms()).unwrap();
    session
        .detach_provider("/api/sync/mega", jar.empty_like())
        .unwrap();
    session.persist(clock_ms()).unwrap();
    let restart = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    assert_eq!(cookie_header(&restart, &mega), "");
    assert_eq!(cookie_header(&restart, &github), "id=git");
    jar.add_cookie_str("id=stale; Path=/api/sync/mega; Max-Age=600; Secure", &mega);
    session.persist(clock_ms()).unwrap();
    let restart = SyncSession::with_protected_store(origin, store, clock_ms());
    assert_eq!(cookie_header(&restart, &mega), "");
    assert_eq!(cookie_header(&restart, &github), "id=git");
}

#[test]
fn fresh_login_and_transient_sibling_survive_a_previous_protected_ceiling() {
    let origin = Url::parse("https://sync.test").unwrap();
    let store = protected_store();
    let session = SyncSession::with_protected_store(origin.clone(), store.clone(), clock_ms());
    let jar = session.jar().unwrap();
    let start = clock_ms();
    let receive = |value: &'static str, now| {
        let header = HeaderValue::from_static(value);
        jar.receive(
            &mut std::iter::once(&header),
            &origin,
            UNIX_EPOCH + Duration::from_millis(now),
        );
    };
    receive("id=old; Path=/; Secure; Max-Age=86400", start);
    receive("ephemeral=yes; Path=/; Secure", start);
    session.persist(start).unwrap();
    let later = start + MAX_PERSISTED_LIFETIME_MS + 1000;
    receive("id=fresh; Path=/; Secure; Max-Age=86400", later);
    session.persist(later).unwrap();
    assert!(cookie_header(&session, &origin).contains("ephemeral=yes"));
    let restart = SyncSession::with_protected_store(origin.clone(), store, later + 1000);
    assert_eq!(cookie_header(&restart, &origin), "id=fresh");
}
