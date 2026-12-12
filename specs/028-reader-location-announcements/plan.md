# Implementation plan

Replace the live behavior on the visible page count with one dedicated
polite status region. Batch relocation announcements with a short inactivity
delay and retire the timer when the reader closes. Keep the range's accessible
value and the page buttons' location descriptions. Verify emitted status
text and keyboard focus in real browsers; manual screen reader acceptance
is tracked separately.
