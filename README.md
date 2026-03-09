# ZapTransfer - Unlimited Peer-to-Peer File Transfer

A zero-cost large file transfer system where files are sent directly between the sender and receiver using WebRTC DataChannels. The server only acts as a signaling server and does not store any files!

## Features
- **Unlimited File Size:** Bypasses server limits by sending files directly in 1MB chunks.
- **Peer-to-Peer:** Uses WebRTC `RTCDataChannel` for maximum speed and zero server load.
- **Real-Time Progress:** Tracks transfer percentage and connection status.
- **Secure:** Files are transmitted directly across peers with WebRTC encryption.
- **Beautiful UI:** Built with Next.js, TailwindCSS, and Lucide React.

## How to run the project locally

You need two terminals to run both the signaling server and the client.

### 1. Start the Signaling Server
Open your first terminal:
```bash
cd server
npm install
npm start
```
*The signaling server runs on port 3001 by default.*

### 2. Start the Client
Open your second terminal:
```bash
cd client
npm install
npm run dev
```
*The client runs on http://localhost:3000.*

### Environment Variables (Optional)
By default, the client tries to connect to the signaling server at `http://localhost:3001`. If you decide to host the signaling server on a cloud provider, create a `.env.local` file in the `client/` folder:
```env
NEXT_PUBLIC_SIGNALING_URL=https://your-server-url.com
```

## Tech Stack
- Frontend: Next.js (React), TailwindCSS, WebRTC
- Backend: Node.js, Express.js, Socket.io
