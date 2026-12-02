# Sign students in with student number, invite by email

**Students** authenticate with their university **Student Number**; staff authenticate with email. New accounts are created by an **Admin** and receive a single-use email **Setup Link** that signs them in and requires them to choose a password. Using the **Student Number** as the login identity avoids making email a hard dependency for daily access, while email remains the delivery channel for setup and password reset.

**Considered Options**: email login for everyone (rejected: not every student can rely on email); separate staff and student login pages (rejected: one identifier field is simpler for users).
