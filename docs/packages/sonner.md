# `sonner`

- **Installed Version**: `2.0.8` (`package.json` range: `^2.0.8`)
- **Dependency Type**: `dependency`
- **Description**: An opinionated toast component for React.
- **License**: `MIT`
- **Homepage**: https://sonner.emilkowal.ski/
- **Project Usage**: Imported in **44** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/index.js`
- **Types**: `./dist/index.d.ts`
- **Export Subpaths**: `sonner`, `sonner/dist/styles.css`
- **Peer Dependencies**: `@types/react@^18.0.0 || ^19.0.0`, `react@^18.0.0 || ^19.0.0 || ^19.0.0-rc`, `react-dom@^18.0.0 || ^19.0.0 || ^19.0.0-rc`

## Usage in This Repository

- **Imported Subpaths**: `sonner`
- **Files**:
  - `src/app/(panel)/admin/components/ApplicationDecisionButtons.tsx`
  - `src/app/(panel)/admin/components/InviteEditorModal.tsx`
  - `src/app/(panel)/admin/email-templates/EmailTemplatesManager.tsx`
  - `src/app/(panel)/admin/payments/page.tsx`
  - `src/app/(panel)/admin/settings/page.tsx`
  - `src/app/(panel)/admin/settings/sections/page.tsx`
  - `src/app/(panel)/admin/users/page.tsx`
  - `src/components/admin/PurgeCacheButton.tsx`
  - `src/components/providers/AppProviders.tsx`
  - `src/features/announcements/components/AnnouncementsManager.tsx`
  - `src/features/applications/components/ApplicationDetailReview.tsx`
  - `src/features/applications/components/ApplicationsRegistry.tsx`
  - `src/features/archives/components/ArchiveReferenceBackfill.tsx`
  - `src/features/archives/components/ArchiveReferencesPanel.tsx`
  - `src/features/archives/components/CitationSection.tsx`
  - `src/features/author/components/CopyrightUpload.tsx`
  - `src/features/author/components/ZenodoDepositCard.tsx`
  - `src/features/chat/components/LiveChatContent.tsx`
  - `src/features/messages/components/MessageDetail.tsx`
  - `src/features/payments/components/PayPalPayment.tsx`
  - ...and 24 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/app/(panel)/admin/components/ApplicationDecisionButtons.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/components/InviteEditorModal.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/email-templates/EmailTemplatesManager.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/payments/page.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/settings/page.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/settings/sections/page.tsx` | `sonner` | `{ toast }` |
| `src/app/(panel)/admin/users/page.tsx` | `sonner` | `{ toast }` |
| `src/components/admin/PurgeCacheButton.tsx` | `sonner` | `{ toast }` |
| `src/components/providers/AppProviders.tsx` | `sonner` | `{ Toaster }` |
| `src/features/announcements/components/AnnouncementsManager.tsx` | `sonner` | `{ toast }` |
| `src/features/applications/components/ApplicationDetailReview.tsx` | `sonner` | `{ toast }` |
| `src/features/applications/components/ApplicationsRegistry.tsx` | `sonner` | `{ toast }` |
| `src/features/archives/components/ArchiveReferenceBackfill.tsx` | `sonner` | `{ toast }` |
| `src/features/archives/components/ArchiveReferencesPanel.tsx` | `sonner` | `{ toast }` |
| `src/features/archives/components/CitationSection.tsx` | `sonner` | `{ toast }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `sonner` | `Toaster` | `(props: ToasterProps & RefAttributes<HTMLElement>) => ReactNode` | — |
| `sonner` | `toast` | `(message: titleT, data?: ExternalToast \| undefined) => string \| number` | — |
| `sonner` | `useSonner` | `() => { toasts: ToastT[]; }` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `sonner` | `Action` | — |
| `sonner` | `ExternalToast` | — |
| `sonner` | `ToastClassnames` | — |
| `sonner` | `ToastT` | — |
| `sonner` | `ToastToDismiss` | — |
| `sonner` | `ToasterProps` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
