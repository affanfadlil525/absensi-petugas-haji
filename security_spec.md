# Security Specification — Absensi Bimtek Petugas

## 1. Data Invariants
1. **Default Deny**: Seluruh path yang tidak didefinisikan secara eksplisit ditolak (`allow read, write: if false`).
2. **Verified Identity**: Seluruh operasi tulis mewajibkan `request.auth != null` dan `request.auth.token.email_verified == true`.
3. **Master Gate**: Dokumen `attendances` hanya dapat dibuat jika dokumen induk `/bimtekLinks/{linkId}` ada dan `isActive == true`.
4. **Max 3x Sehari & Anti-Duplikasi**: `attendanceId` wajib berformat `${dateKey}_${sessionId}_${userId}` dengan `dateKey` pada `2026-12-16` s.d. `2026-12-25` dan `sessionId` salah satu dari `pagi`, `siang`, `malam`.
5. **Server-Side Time & Date Gate**: Pengisian melalui link peserta (`entrySource == 'participant_link'`) wajib lolos validasi `request.time` sesuai zona waktu link (16–25 Desember 2026; Pagi 05.00–08.00, Siang 13.00–14.00, Malam 19.00–20.00).
6. **PII Isolation**: Data `attendances` mengandung nama, NIP/nomor peserta, dan email; operasi `get` dan `list` dibatasi hanya untuk pemilik (`resource.data.userId == request.auth.uid`) atau `isAdmin()`.
7. **Immutable Timestamps & Ownership**: `createdAt`, `recordedAt` wajib sama dengan `request.time`; `createdBy` dan `userId` tidak dapat diubah saat pembaruan.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Create `attendances` dengan `request.auth == null`.
2. **Unverified Email Spoof**: Create `bimtekLinks` dengan `email == 'affanfadlil525@gmail.com'` tetapi `email_verified == false`.
3. **Shadow / Ghost Field Injection**: Create `attendances` dengan tambahan field `isApproved: true`.
4. **Identity Spoofing**: Peserta A mencoba membuat `attendances` dengan `userId: 'userB'`.
5. **Duplicate / Arbitrary Doc ID Bypass**: Create `attendances/custom-id-999` yang tidak sesuai format `${dateKey}_${sessionId}_${userId}`.
6. **Out-of-Period Date**: Create `attendances` dengan `dateKey: '2026-12-15'` atau `'2026-12-26'`.
7. **Out-of-Window Participant Submission**: Peserta submit `entrySource: 'participant_link'` pada jam 10:00 WIB atau tanggal 14 Desember 2026.
8. **Privilege Escalation**: Non-admin mencoba membuat dokumen di `/admins/{uid}` atau `/bimtekLinks/{linkId}`.
9. **Non-Admin Manual Override Spoof**: Non-admin mengirim `entrySource: 'admin_manual'`.
10. **Orphaned Attendance**: Create `attendances` pada `linkId` yang tidak ada atau `isActive == false`.
11. **Oversized Payload / Resource Poisoning**: `participantName` > 100 karakter atau `linkId` > 128 karakter dengan karakter ilegal (`../../etc`).
12. **Blanket PII Scraping**: Non-admin menjalankan `list` pada `/bimtekLinks/{linkId}/attendances` tanpa filter `where('userId', '==', uid)`.
