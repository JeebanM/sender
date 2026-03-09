# Advanced WebRTC DataChannel Implementation Plan

We are upgrading the file transfer app to support production-level reliability, including resume capabilities, parallel chunking, and SHA-256 integrity verification.

## User Review Required
> [!IMPORTANT]
> To support parallel chunking while keeping ACKs and Resume functionality, we will use a "sliding window" or concurrent queue approach. The data channel will send up to `N` chunks concurrently.
> Also, for SHA-256 hashing in the browser, we will use the native `crypto.subtle.digest` API. For extremely large files (GBs), calculating the full file hash might require reading it twice (once for hashing, once for sending), which takes time. I will show a hashing progress indicator. Does this sound acceptable?

## Proposed Changes

### Backend (Signaling Server)
- No major changes required here. The signaling server is already doing its job (relaying offers, answers, ICE). We will keep it as is.

### Frontend Utilities
- **[NEW] `client/utils/webrtc.js`**: Reusable abstractions for setting up `RTCPeerConnection`, DataChannels, and handling STUN/TURN fallback configurations.
- **[NEW] `client/utils/chunkProtocol.js`**: Core logic for:
  - Splitting files into 1MB chunks.
  - Generating and verifying SHA-256 hashes (`crypto.subtle`).
  - Managing sender window (parallel chunk sending).
  - Managing receiver buffer and tracking missing/received chunks.

### Frontend Pages & Components
- **[MODIFY] [client/pages/send.js](file:///e:/sender/client/pages/send.js)**:
  - Integrate new `webrtc` and `chunkProtocol` utilities.
  - Calculate SHA-256 hash before entering `ready_to_share` status.
  - Implement dynamic speed and ETA calculations.
  - Support "Resume" by handling `META_ACK` from the receiver indicating already possessed chunks.
- **[MODIFY] [client/pages/receive.js](file:///e:/sender/client/pages/receive.js)**:
  - Buffer chunks out-of-order in an array.
  - Send `ACK` messages back to the sender for every chunk received.
  - Send `META_ACK` with a bitfield or array of missing chunks for resume support.
  - Compute receiver-side SHA-256 and verify against sender's hash.
- **[MODIFY] [client/components/ProgressBar.js](file:///e:/sender/client/components/ProgressBar.js)**: Update to include ETA and robust speed formatting.

## Transfer Protocol Design
We will define strict JSON layouts for control messages on the DataChannel:
1. `{ type: 'META', name, size, mimeType, totalChunks, hash }`
2. `{ type: 'META_ACK', receivedChunks: [0, 1, 3] }` -> Sent by receiver to trigger resume
3. `ArrayBuffer` for chunk data. We will prefix the first 4 bytes of every chunk payload with a 32-bit integer representing its `chunkIndex`.
4. `{ type: 'ACK', index }` -> Sent by receiver after saving a chunk
5. `{ type: 'EOF' }`

## Verification Plan
1. Local testing of standard transfer.
2. Disconnecting a peer mid-transfer and rejoining the same room to observe resume functionality starting from the missing chunks.
3. Viewing the console logs for validation of SHA-256 hashes.
