# Architecture & Flow Diagrams
## Secure Communication Platform

**Document Version:** 1.0  
**Date:** December 3, 2025  
**Purpose:** Textual descriptions and scripts for generating diagrams

---

## 1. High-Level System Architecture Diagram

### 1.1 Textual Description

**Title:** Secure Communication Platform - System Architecture

**Components (Left to Right, Top to Bottom):**

**Layer 1: Client Layer**
- **Web Browser** (top-left)
  - React Application
  - Crypto Libraries
  - WebSocket Client
  
**Layer 2: Network Layer**
- **HTTPS/WSS** (center-top)
  - TLS 1.3 Encryption
  - Certificate Pinning
  - Mutual Authentication

**Layer 3: Server Layer**
- **API Gateway** (center)
  - Rate Limiting
  - Request Validation
  - Load Balancing
  
- **Application Servers** (center-right)
  - Express.js
  - Socket.io
  - Middleware Stack

**Layer 4: Data Layer**
- **MongoDB** (bottom-center)
  - Encrypted Collections
  - Indexed Queries
  - Backup & Recovery

- **File Storage** (bottom-right)
  - Encrypted Files
  - Chunk Storage
  - Access Control

**Layer 5: Security Layer**
- **Authentication** (left-side)
  - JWT Tokens
  - MFA/TOTP
  - Session Management

- **Encryption** (right-side)
  - AES-256-GCM
  - ECDH Key Exchange
  - Digital Signatures

**Connections:**
- Browser → API Gateway (HTTPS)
- Browser → WebSocket (WSS)
- API Gateway → Application Servers
- Application Servers → MongoDB
- Application Servers → File Storage
- All connections encrypted

### 1.2 Mermaid Diagram Script

```mermaid
graph TB
    subgraph Client["🖥️ CLIENT LAYER"]
        Browser["Web Browser<br/>React App"]
        Crypto["Crypto Libraries<br/>AES-256-GCM<br/>ECDH"]
        WS["WebSocket Client<br/>Socket.io"]
    end
    
    subgraph Network["🔒 NETWORK LAYER"]
        HTTPS["HTTPS/TLS 1.3<br/>Certificate Pinning<br/>Mutual Auth"]
        WSS["WSS<br/>Secure WebSocket<br/>Certificate Pinning"]
    end
    
    subgraph Server["🖧 SERVER LAYER"]
        Gateway["API Gateway<br/>Rate Limiting<br/>Validation"]
        AppServer["Application Servers<br/>Express.js<br/>Socket.io"]
        Auth["Auth Service<br/>JWT<br/>MFA"]
        Crypto2["Crypto Service<br/>Key Exchange<br/>Signatures"]
    end
    
    subgraph Data["💾 DATA LAYER"]
        MongoDB["MongoDB<br/>Encrypted Collections<br/>Indexed Queries"]
        FileStore["File Storage<br/>Encrypted Files<br/>Chunks"]
    end
    
    Browser --> HTTPS
    Browser --> WSS
    Crypto --> HTTPS
    WS --> WSS
    
    HTTPS --> Gateway
    WSS --> AppServer
    
    Gateway --> AppServer
    AppServer --> Auth
    AppServer --> Crypto2
    
    Auth --> MongoDB
    Crypto2 --> MongoDB
    AppServer --> FileStore
    
    style Client fill:#e1f5ff
    style Network fill:#fff3e0
    style Server fill:#f3e5f5
    style Data fill:#e8f5e9
```

### 1.3 ASCII Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Browser    │  │   Crypto     │  │  WebSocket   │              │
│  │  React App   │  │  Libraries   │  │   Client     │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
└─────────┼──────────────────┼──────────────────┼────────────────────┘
          │                  │                  │
          │   HTTPS/TLS 1.3  │   WSS Secure    │
          │   Certificate    │   WebSocket     │
          │   Pinning        │   Pinning       │
          │                  │                 │
┌─────────┼──────────────────┼─────────────────┼────────────────────┐
│         ▼                  ▼                 ▼                    │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              API GATEWAY / REVERSE PROXY                   │  │
│  │  - Rate Limiting    - Request Validation                   │  │
│  │  - Load Balancing   - Security Headers                     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                            │                                      │
│  ┌────────────────────────┴─────────────────────────────────┐    │
│  │                                                           │    │
│  ▼                                                           ▼    │
│  ┌──────────────────────┐                    ┌──────────────────┐│
│  │ Application Servers  │                    │ Authentication   ││
│  │ - Express.js         │                    │ - JWT Tokens     ││
│  │ - Socket.io          │                    │ - MFA/TOTP       ││
│  │ - Middleware Stack   │                    │ - Sessions       ││
│  └──────────┬───────────┘                    └──────────────────┘│
│             │                                                    │
│  ┌──────────┴──────────┐                                        │
│  │                     │                                        │
│  ▼                     ▼                                        │
│  ┌──────────────────┐  ┌──────────────────┐                    │
│  │   MongoDB        │  │  Encryption      │                    │
│  │ - Users          │  │  - AES-256-GCM   │                    │
│  │ - Messages       │  │  - ECDH Keys     │                    │
│  │ - Contacts       │  │  - Signatures    │                    │
│  │ - Files          │  └──────────────────┘                    │
│  │ - Sessions       │                                          │
│  └──────────────────┘                                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              FILE STORAGE (Encrypted)                    │  │
│  │  - Encrypted Files    - Chunk Storage                    │  │
│  │  - Access Control     - Integrity Verification           │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Client-Side Application Flow

### 2.1 Textual Description

**Title:** Client-Side Application Flow Diagram

**Starting Point:** User Opens Application

**Flow Sequence:**

1. **Application Initialization**
   - Load React App
   - Initialize Crypto Libraries
   - Load Stored Session Token (if exists)
   - Connect to WebSocket

2. **Authentication Check**
   - Decision: Is user logged in?
   - If NO → Go to Login Page
   - If YES → Go to Dashboard

3. **Login Flow**
   - User enters email and password
   - Send credentials via HTTPS POST
   - Server validates and returns JWT token
   - Store token in httpOnly cookie
   - Redirect to Dashboard

4. **MFA Flow (if enabled)**
   - User enters TOTP code
   - Verify code on server
   - Generate session
   - Redirect to Dashboard

5. **Dashboard Load**
   - Load user profile
   - Initialize WebSocket connection
   - Load contacts list
   - Load message history
   - Initialize crypto session

6. **User Actions**
   - **Send Message:**
     - Encrypt message locally
     - Send via WebSocket
     - Log encryption event
   
   - **Receive Message:**
     - Receive encrypted message
     - Decrypt locally
     - Display in UI
     - Log decryption event
   
   - **Share File:**
     - Select file
     - Encrypt file chunks
     - Upload to server
     - Share with recipient
   
   - **Download File:**
     - Request file
     - Download encrypted chunks
     - Decrypt locally
     - Verify integrity
     - Save to device

7. **Logout**
   - Clear session
   - Disconnect WebSocket
   - Clear stored credentials
   - Redirect to Login

### 2.2 Mermaid Diagram Script

```mermaid
flowchart TD
    Start["🚀 Application Start"] --> Init["Initialize<br/>React App<br/>Crypto Libraries"]
    Init --> CheckAuth{"Is User<br/>Logged In?"}
    
    CheckAuth -->|No| Login["📝 Login Page"]
    CheckAuth -->|Yes| Dashboard["📊 Dashboard"]
    
    Login --> EnterCreds["Enter Email<br/>& Password"]
    EnterCreds --> SendLogin["Send via HTTPS<br/>POST /auth/login"]
    SendLogin --> ValidateServer{"Server<br/>Validates"}
    
    ValidateServer -->|Invalid| LoginError["❌ Login Failed<br/>Show Error"]
    LoginError --> Login
    
    ValidateServer -->|Valid| CheckMFA{"MFA<br/>Enabled?"}
    
    CheckMFA -->|No| StoreToken["Store JWT Token<br/>in httpOnly Cookie"]
    CheckMFA -->|Yes| MFAPrompt["📱 Enter TOTP Code"]
    MFAPrompt --> VerifyMFA["Verify Code<br/>on Server"]
    VerifyMFA --> MFAValid{"Code<br/>Valid?"}
    MFAValid -->|No| MFAError["❌ Invalid Code"]
    MFAError --> MFAPrompt
    MFAValid -->|Yes| StoreToken
    
    StoreToken --> Dashboard
    
    Dashboard --> LoadProfile["Load User Profile"]
    LoadProfile --> InitWS["Initialize WebSocket<br/>Connection"]
    InitWS --> LoadContacts["Load Contacts List"]
    LoadContacts --> LoadMessages["Load Message History"]
    LoadMessages --> ReadyApp["✅ App Ready"]
    
    ReadyApp --> UserAction{"User<br/>Action?"}
    
    UserAction -->|Send Message| SendMsg["Encrypt Message<br/>AES-256-GCM"]
    SendMsg --> SendViaWS["Send via WebSocket"]
    SendViaWS --> LogEncrypt["Log Encryption Event"]
    LogEncrypt --> UserAction
    
    UserAction -->|Receive Message| RecvMsg["Receive Encrypted<br/>Message"]
    RecvMsg --> DecryptMsg["Decrypt Locally<br/>AES-256-GCM"]
    DecryptMsg --> DisplayMsg["Display in Chat"]
    DisplayMsg --> LogDecrypt["Log Decryption Event"]
    LogDecrypt --> UserAction
    
    UserAction -->|Share File| SelectFile["Select File"]
    SelectFile --> EncryptChunks["Encrypt File Chunks<br/>AES-256-GCM"]
    EncryptChunks --> UploadChunks["Upload Chunks<br/>to Server"]
    UploadChunks --> ShareFile["Share with Recipient"]
    ShareFile --> UserAction
    
    UserAction -->|Download File| RequestFile["Request File"]
    RequestFile --> DownloadChunks["Download Encrypted<br/>Chunks"]
    DownloadChunks --> DecryptFile["Decrypt File<br/>AES-256-GCM"]
    DecryptFile --> VerifyIntegrity["Verify Integrity<br/>SHA-256"]
    VerifyIntegrity --> SaveFile["Save to Device"]
    SaveFile --> UserAction
    
    UserAction -->|Logout| Logout["Clear Session<br/>Disconnect WebSocket<br/>Clear Credentials"]
    Logout --> Login
    
    style Start fill:#4CAF50,color:#fff
    style Dashboard fill:#2196F3,color:#fff
    style Login fill:#FF9800,color:#fff
    style ReadyApp fill:#4CAF50,color:#fff
    style Logout fill:#F44336,color:#fff
```

### 2.3 ASCII Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                  CLIENT-SIDE APPLICATION FLOW                   │
└─────────────────────────────────────────────────────────────────┘

                          START
                            │
                            ▼
                    ┌──────────────────┐
                    │  Initialize App  │
                    │  Load Crypto Lib │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │ Check Auth Token │
                    └────┬──────────┬──┘
                         │          │
                    NO   │          │   YES
                    ┌────▼──┐   ┌──▼────┐
                    │ LOGIN │   │DASHBOARD
                    └────┬──┘   └────┬───┘
                         │           │
                         ▼           ▼
                    ┌─────────┐  ┌──────────────┐
                    │ Enter   │  │ Load Profile │
                    │ Creds   │  │ Init WebSocket
                    └────┬────┘  │ Load Contacts
                         │       │ Load Messages
                         ▼       └──────┬───────┘
                    ┌─────────┐         │
                    │ Send    │         ▼
                    │ HTTPS   │    ┌─────────┐
                    │ POST    │    │ APP READY
                    └────┬────┘    └────┬────┘
                         │             │
                         ▼             ▼
                    ┌─────────┐    ┌──────────────┐
                    │ MFA?    │    │ USER ACTIONS │
                    └────┬────┘    └──────┬───────┘
                    YES  │  NO            │
                    ┌────▼──┐  ┌─────────┐│
                    │ TOTP  │  │ Store   ││
                    │ Code  │  │ Token   ││
                    └────┬──┘  └────┬────┘│
                         │          │    │
                         └──────┬───┘    │
                                │       │
                    ┌───────────┴───────┴──────────────┐
                    │                                  │
                    ▼                                  ▼
            ┌──────────────────┐          ┌──────────────────┐
            │  SEND MESSAGE    │          │ RECEIVE MESSAGE  │
            │  1. Encrypt      │          │  1. Decrypt      │
            │  2. Send WSS     │          │  2. Display      │
            │  3. Log Event    │          │  3. Log Event    │
            └──────────────────┘          └──────────────────┘
                    │                                  │
                    └──────────────┬───────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ▼                             ▼
            ┌──────────────────┐        ┌──────────────────┐
            │  SHARE FILE      │        │ DOWNLOAD FILE    │
            │  1. Select       │        │  1. Request      │
            │  2. Encrypt      │        │  2. Download     │
            │  3. Upload       │        │  3. Decrypt      │
            │  4. Share        │        │  4. Verify       │
            └──────────────────┘        │  5. Save         │
                    │                   └──────────────────┘
                    │                             │
                    └──────────────┬──────────────┘
                                   │
                                   ▼
                            ┌────────────┐
                            │  LOGOUT    │
                            │  Clear All │
                            └────────────┘
```

---

## 3. Key Exchange Protocol Message Flow

### 3.1 Textual Description

**Title:** ECDH Key Exchange Protocol - 4-Phase Message Flow

**Participants:**
- **Client A** (Initiator)
- **Client B** (Responder)
- **Server** (Intermediary)

**Phase 1: Initiation (Client A → Server)**

Message Type: KEY_EXCHANGE_INIT
- Sender: Client A
- Recipient: Client B
- Content:
  - Ephemeral Public Key (A_pub)
  - Timestamp
  - Signature (signed with A's private key)
  - Key Exchange ID
- Transport: HTTPS POST to /api/key-exchange/initiate

**Phase 2: Response (Client B → Server)**

Message Type: KEY_EXCHANGE_RESPONSE
- Sender: Client B
- Recipient: Client A
- Content:
  - Ephemeral Public Key (B_pub)
  - Timestamp
  - Signature (signed with B's private key)
  - Key Exchange ID (same as Phase 1)
- Transport: HTTPS POST to /api/key-exchange/respond

**Phase 3: Confirmation (Client A → Server)**

Message Type: KEY_EXCHANGE_CONFIRM
- Sender: Client A
- Content:
  - Shared Secret Hash (HKDF-SHA256)
  - Signature verification result
  - Key Exchange ID
- Transport: HTTPS POST to /api/key-exchange/confirm

**Phase 4: Session Established**

- Both clients derive session key from shared secret
- Session key used for AES-256-GCM encryption
- Ephemeral keys discarded
- Session stored on server with TTL

**Security Properties:**
- Forward Secrecy: Ephemeral keys used
- Authentication: Digital signatures verify identity
- Integrity: ECDH ensures key agreement correctness
- Freshness: Timestamps prevent replay

### 3.2 Mermaid Diagram Script

```mermaid
sequenceDiagram
    participant CA as Client A<br/>Initiator
    participant Server
    participant CB as Client B<br/>Responder
    
    Note over CA,CB: Phase 1: Initiation
    CA->>CA: Generate Ephemeral<br/>Key Pair (A_pub, A_priv)
    CA->>Server: POST /key-exchange/initiate<br/>{ A_pub, timestamp, sig_A }
    Server->>Server: Store Key Exchange<br/>State
    Server->>CB: Notify: Key Exchange<br/>from Client A
    
    Note over CA,CB: Phase 2: Response
    CB->>CB: Generate Ephemeral<br/>Key Pair (B_pub, B_priv)
    CB->>Server: POST /key-exchange/respond<br/>{ B_pub, timestamp, sig_B }
    Server->>Server: Verify Signature<br/>Update State
    Server->>CA: Notify: Response<br/>from Client B
    
    Note over CA,CB: Phase 3: Key Agreement
    CA->>CA: Compute Shared Secret<br/>ECDH(A_priv, B_pub)
    CA->>CA: Derive Session Key<br/>HKDF-SHA256
    CA->>Server: POST /key-exchange/confirm<br/>{ shared_secret_hash, sig_A }
    
    CB->>CB: Compute Shared Secret<br/>ECDH(B_priv, A_pub)
    CB->>CB: Derive Session Key<br/>HKDF-SHA256
    
    Note over CA,CB: Phase 4: Session Active
    Server->>Server: Verify Confirmation<br/>Mark Session Active
    CA->>CB: Encrypted Messages<br/>using Session Key
    CB->>CA: Encrypted Messages<br/>using Session Key
    
    Note over CA,CB: Cleanup
    CA->>CA: Delete A_priv
    CB->>CB: Delete B_priv
    Server->>Server: Store Session<br/>with TTL
```

### 3.3 ASCII Diagram

```
┌────────────────────────────────────────────────────────────────┐
│         ECDH KEY EXCHANGE PROTOCOL - 4 PHASE FLOW              │
└────────────────────────────────────────────────────────────────┘

CLIENT A                    SERVER                    CLIENT B
(Initiator)                                          (Responder)

    │                         │                         │
    │  PHASE 1: INITIATION    │                         │
    │                         │                         │
    ├─ Generate Ephemeral    │                         │
    │  Key Pair (A_pub,      │                         │
    │  A_priv)               │                         │
    │                         │                         │
    ├─ Sign with Private Key │                         │
    │                         │                         │
    │  POST /key-exchange/initiate                     │
    │  { A_pub, timestamp, sig_A }                     │
    ├────────────────────────►│                         │
    │                         │ Store Key Exchange     │
    │                         │ State                  │
    │                         │ Notify Client B        │
    │                         ├────────────────────────►│
    │                         │                         │
    │                         │  PHASE 2: RESPONSE     │
    │                         │                         │
    │                         │  ├─ Generate Ephemeral│
    │                         │  │  Key Pair (B_pub,  │
    │                         │  │  B_priv)           │
    │                         │  │                    │
    │                         │  ├─ Sign with Private │
    │                         │  │  Key               │
    │                         │  │                    │
    │                         │  POST /key-exchange/respond
    │                         │  { B_pub, timestamp, sig_B }
    │                         │◄────────────────────────┤
    │                         │ Verify Signature       │
    │                         │ Update State           │
    │                         │ Notify Client A        │
    │◄────────────────────────┤                         │
    │                         │                         │
    │  PHASE 3: KEY AGREEMENT │                         │
    │                         │                         │
    ├─ Compute Shared Secret │  ├─ Compute Shared     │
    │  ECDH(A_priv, B_pub)   │  │  Secret             │
    │                         │  │  ECDH(B_priv,      │
    ├─ Derive Session Key    │  │  A_pub)             │
    │  HKDF-SHA256           │  │                     │
    │                         │  ├─ Derive Session    │
    │  POST /key-exchange/confirm                     │
    │  { shared_secret_hash, sig_A }                  │
    ├────────────────────────►│  │  Key               │
    │                         │  │  HKDF-SHA256       │
    │                         │ Verify Confirmation   │
    │                         │ Mark Session Active   │
    │                         │                         │
    │  PHASE 4: SESSION ACTIVE│                         │
    │                         │                         │
    ├─ Delete A_priv         │  ├─ Delete B_priv     │
    │                         │  │                    │
    │  Encrypted Messages (AES-256-GCM)               │
    ├────────────────────────────────────────────────►│
    │                         │                         │
    │◄────────────────────────────────────────────────┤
    │  Encrypted Messages (AES-256-GCM)               │
    │                         │                         │
    │                         │ Store Session         │
    │                         │ with TTL              │
    │                         │                         │
```

---

## 4. Message Encryption/Decryption Workflow

### 4.1 Textual Description

**Title:** Message Encryption and Decryption Workflow

**ENCRYPTION PROCESS (Sender Side):**

**Step 1: Prepare Message**
- Input: Plain text message
- Get session key from session manager
- Generate random IV (12 bytes)
- Get sequence number for replay protection

**Step 2: Encrypt Message**
- Algorithm: AES-256-GCM
- Input: plaintext, session key, IV
- Output: ciphertext, authentication tag

**Step 3: Add Metadata**
- Sequence number
- Timestamp
- Sender ID
- Recipient ID
- Nonce (for replay protection)

**Step 4: Sign Message**
- Algorithm: ECDSA (P-256, SHA-256)
- Input: ciphertext + metadata
- Output: digital signature

**Step 5: Package Message**
- Combine:
  - Ciphertext
  - IV
  - Authentication Tag
  - Signature
  - Metadata
- Format as JSON

**Step 6: Send Message**
- Transport: WebSocket (WSS)
- Log encryption event
- Wait for delivery confirmation

**DECRYPTION PROCESS (Recipient Side):**

**Step 1: Receive Message**
- Receive encrypted packet via WebSocket
- Parse JSON structure
- Extract all components

**Step 2: Verify Signature**
- Algorithm: ECDSA (P-256, SHA-256)
- Input: ciphertext + metadata, signature, sender's public key
- Output: signature valid or invalid
- If invalid: reject message, log security event

**Step 3: Check Replay Protection**
- Check nonce against cache
- Check sequence number against previous
- Check timestamp freshness (±5 minutes)
- If replay detected: reject message, log security event

**Step 4: Decrypt Message**
- Algorithm: AES-256-GCM
- Input: ciphertext, session key, IV, authentication tag
- Output: plaintext or decryption error

**Step 5: Verify Authentication Tag**
- GCM mode automatically verifies tag
- If tag invalid: reject message, log security event

**Step 6: Display Message**
- Log decryption event
- Add to message history
- Display in UI
- Send read receipt

### 4.2 Mermaid Diagram Script

```mermaid
flowchart LR
    subgraph Encrypt["🔐 ENCRYPTION (SENDER)"]
        E1["📝 Prepare<br/>Message"]
        E2["Generate<br/>Random IV<br/>12 bytes"]
        E3["Get Session<br/>Key"]
        E4["Get Sequence<br/>Number"]
        E5["🔒 AES-256-GCM<br/>Encrypt"]
        E6["✍️ ECDSA Sign<br/>Ciphertext"]
        E7["📦 Package<br/>JSON"]
        E8["📤 Send via<br/>WebSocket"]
        
        E1 --> E2
        E2 --> E3
        E3 --> E4
        E4 --> E5
        E5 --> E6
        E6 --> E7
        E7 --> E8
    end
    
    subgraph Decrypt["🔓 DECRYPTION (RECIPIENT)"]
        D1["📥 Receive<br/>Message"]
        D2["✔️ Verify<br/>Signature"]
        D3{"Signature<br/>Valid?"}
        D4["🔄 Check Replay<br/>Protection"]
        D5{"Replay<br/>Attack?"}
        D6["🔓 AES-256-GCM<br/>Decrypt"]
        D7["✔️ Verify Auth<br/>Tag"]
        D8{"Auth Tag<br/>Valid?"}
        D9["💬 Display<br/>Message"]
        D10["📝 Log Event"]
        D11["❌ Reject<br/>Message"]
        
        D1 --> D2
        D2 --> D3
        D3 -->|No| D11
        D3 -->|Yes| D4
        D4 --> D5
        D5 -->|Yes| D11
        D5 -->|No| D6
        D6 --> D7
        D7 --> D8
        D8 -->|No| D11
        D8 -->|Yes| D9
        D9 --> D10
        D11 --> D10
    end
    
    E8 -->|WebSocket| D1
    
    style Encrypt fill:#c8e6c9
    style Decrypt fill:#ffccbc
```

### 4.3 ASCII Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│        MESSAGE ENCRYPTION & DECRYPTION WORKFLOW                 │
└─────────────────────────────────────────────────────────────────┘

SENDER SIDE (ENCRYPTION)          RECEIVER SIDE (DECRYPTION)
─────────────────────────         ────────────────────────

1. Prepare Message                1. Receive Message
   ├─ Plain text                     ├─ Parse JSON
   ├─ Get session key                ├─ Extract components
   └─ Generate IV (12B)              └─ Get sender's public key
        │                                 │
        ▼                                 ▼
2. Encrypt Message                2. Verify Signature
   ├─ Algorithm: AES-256-GCM         ├─ Algorithm: ECDSA
   ├─ Input: plaintext, key, IV      ├─ Input: ciphertext, sig
   └─ Output: ciphertext, tag        └─ Output: valid/invalid
        │                                 │
        ▼                                 ▼
3. Add Metadata                   3. Check Replay Protection
   ├─ Sequence number                ├─ Check nonce cache
   ├─ Timestamp                      ├─ Check sequence number
   ├─ Sender/Recipient IDs           └─ Check timestamp (±5 min)
   └─ Nonce                              │
        │                                 ▼
        ▼                            4. Decrypt Message
4. Sign Message                       ├─ Algorithm: AES-256-GCM
   ├─ Algorithm: ECDSA                ├─ Input: ciphertext, key, IV
   ├─ Input: ciphertext + metadata    └─ Output: plaintext
   └─ Output: signature                   │
        │                                 ▼
        ▼                            5. Verify Auth Tag
5. Package Message                    ├─ GCM auto-verification
   ├─ Ciphertext                      └─ Valid/Invalid
   ├─ IV                                  │
   ├─ Auth Tag                            ▼
   ├─ Signature                      6. Display Message
   └─ Metadata                           ├─ Add to history
        │                                ├─ Display in UI
        ▼                                ├─ Send read receipt
6. Send via WebSocket                  └─ Log event
   └─ Encrypted transport
        │
        ├─────────────────────────────────┤
        │                                 │
        │    HTTPS/WSS Encrypted          │
        │    Transport Layer              │
        │                                 │
        └─────────────────────────────────┘
```

---

## 5. File Upload & Encryption Workflow

### 5.1 Textual Description

**Title:** File Upload, Encryption, and Sharing Workflow

**FILE UPLOAD PROCESS:**

**Step 1: File Selection**
- User selects file from device
- Get file metadata:
  - File name
  - File size
  - MIME type
  - Last modified date

**Step 2: Initiate Upload**
- Send POST /api/files/upload/init
- Server creates file record
- Returns file ID
- Returns chunk size (1MB)

**Step 3: Chunk File**
- Split file into 1MB chunks
- Calculate SHA-256 hash for each chunk
- Keep track of chunk index

**Step 4: Encrypt Each Chunk**
- Algorithm: AES-256-GCM
- Generate random IV for each chunk
- Encrypt chunk data
- Get authentication tag
- Calculate checksum

**Step 5: Upload Chunks**
- For each chunk:
  - POST /api/files/upload/chunk
  - Send encrypted data
  - Send IV, auth tag, checksum
  - Send chunk index
  - Receive confirmation
  - Update progress bar

**Step 6: Complete Upload**
- POST /api/files/upload/complete
- Send file checksum
- Send total chunks count
- Server verifies integrity
- Server stores file metadata

**Step 7: Share File**
- POST /api/files/:fileId/share
- Specify recipient user ID
- Set permissions (READ, DOWNLOAD)
- Set expiration date (optional)
- Server creates share record

**FILE DOWNLOAD PROCESS:**

**Step 1: Request File**
- GET /api/files/:fileId/metadata
- Verify access permissions
- Get file metadata
- Get chunk count

**Step 2: Download Chunks**
- For each chunk:
  - GET /api/files/:fileId/chunk/:index
  - Receive encrypted chunk
  - Receive IV, auth tag, checksum
  - Verify checksum
  - Update progress bar

**Step 3: Decrypt Chunks**
- For each chunk:
  - Algorithm: AES-256-GCM
  - Decrypt using session key
  - Verify authentication tag
  - Combine chunks

**Step 4: Verify Integrity**
- Calculate SHA-256 of complete file
- Compare with stored checksum
- If mismatch: reject file

**Step 5: Save File**
- Save to device downloads
- Log download event
- Update file access log

### 5.2 Mermaid Diagram Script

```mermaid
flowchart TD
    subgraph Upload["📤 FILE UPLOAD"]
        U1["Select File"]
        U2["Get Metadata"]
        U3["POST /upload/init"]
        U4["Split into<br/>1MB Chunks"]
        U5["Encrypt Each<br/>Chunk<br/>AES-256-GCM"]
        U6["POST /upload/chunk<br/>for each chunk"]
        U7["POST /upload/complete"]
        U8["✅ Upload Done"]
    end
    
    subgraph Share["🔗 FILE SHARING"]
        S1["Select Recipient"]
        S2["Set Permissions"]
        S3["Set Expiration"]
        S4["POST /share"]
        S5["✅ File Shared"]
    end
    
    subgraph Download["📥 FILE DOWNLOAD"]
        D1["GET /metadata"]
        D2["Check Permissions"]
        D3["GET /chunk/:index<br/>for each chunk"]
        D4["Decrypt Each<br/>Chunk<br/>AES-256-GCM"]
        D5["Verify Auth Tag"]
        D6["Combine Chunks"]
        D7["Verify Integrity<br/>SHA-256"]
        D8["Save to Device"]
        D9["✅ Download Done"]
    end
    
    U1 --> U2 --> U3 --> U4 --> U5 --> U6 --> U7 --> U8
    U8 --> S1 --> S2 --> S3 --> S4 --> S5
    S5 -.->|Recipient| D1 --> D2 --> D3 --> D4 --> D5 --> D6 --> D7 --> D8 --> D9
    
    style Upload fill:#bbdefb
    style Share fill:#c8e6c9
    style Download fill:#ffe0b2
```

### 5.3 ASCII Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│         FILE UPLOAD, SHARING & DOWNLOAD WORKFLOW                │
└─────────────────────────────────────────────────────────────────┘

UPLOAD PROCESS                SHARING PROCESS         DOWNLOAD PROCESS
─────────────────             ───────────────         ────────────────

1. Select File                1. Select Recipient     1. Request File
   ├─ File name                  ├─ User ID              ├─ File ID
   ├─ File size                  ├─ Permissions         └─ Verify access
   └─ MIME type                  └─ Expiration             │
        │                             │                    ▼
        ▼                             ▼               2. Get Metadata
2. Initiate Upload            2. POST /share             ├─ Chunk count
   ├─ POST /init                  ├─ Create record        └─ File size
   ├─ Get file ID                 ├─ Store permissions       │
   └─ Get chunk size              └─ Set TTL               ▼
        │                             │               3. Download Chunks
        ▼                             ▼                  ├─ GET /chunk/:i
3. Split into Chunks          3. ✅ File Shared          ├─ For each chunk
   ├─ 1MB chunks                  │                       ├─ Get IV, tag
   ├─ SHA-256 hash                │                       └─ Verify checksum
   └─ Track index                 │                          │
        │                         │                          ▼
        ▼                         │                   4. Decrypt Chunks
4. Encrypt Chunks             │                          ├─ AES-256-GCM
   ├─ AES-256-GCM            │                          ├─ Verify tag
   ├─ Random IV              │                          └─ Combine
   ├─ Auth tag               │                             │
   └─ Checksum               │                             ▼
        │                    │                      5. Verify Integrity
        ▼                    │                          ├─ SHA-256
5. Upload Chunks             │                          ├─ Compare hash
   ├─ POST /chunk            │                          └─ Valid/Invalid
   ├─ For each chunk         │                             │
   ├─ Send encrypted data    │                             ▼
   ├─ Send IV, tag, checksum │                      6. Save File
   └─ Update progress        │                          ├─ Save to device
        │                    │                          ├─ Log event
        ▼                    │                          └─ Update access
6. Complete Upload           │                             │
   ├─ POST /complete         │                             ▼
   ├─ Send file checksum     │                      7. ✅ Download Done
   ├─ Verify integrity       │
   └─ Store metadata         │
        │                    │
        ▼                    │
   7. ✅ Upload Done ────────┘
```

---

## 6. Database Schema Diagram

### 6.1 Textual Description

**Title:** MongoDB Database Schema

**Collections:**

**1. Users Collection**
- _id: ObjectId (Primary Key)
- email: String (Encrypted, Indexed)
- phone: String (Encrypted)
- name: String
- password: String (Hashed with bcrypt)
- role: String (user, admin)
- mfaEnabled: Boolean
- mfaSecret: String (Encrypted)
- failedLoginAttempts: Number
- lastFailedLogin: Date
- lockedUntil: Date
- createdAt: Date (Indexed)
- updatedAt: Date

**2. Contacts Collection**
- _id: ObjectId
- userId: ObjectId (Foreign Key → Users, Indexed)
- contactUserId: ObjectId (Foreign Key → Users, Indexed)
- status: String (pending, accepted, blocked)
- addedAt: Date
- acceptedAt: Date

**3. Messages Collection**
- _id: ObjectId
- senderId: ObjectId (Foreign Key → Users, Indexed)
- recipientId: ObjectId (Foreign Key → Users, Indexed)
- ciphertext: String (Encrypted)
- iv: String (Hex)
- authTag: String (Hex)
- signature: String (Hex)
- sequenceNumber: Number
- nonce: String (Hex)
- timestamp: Date (Indexed)
- deliveryStatus: Object
  - sent: Boolean
  - delivered: Boolean
  - deliveredAt: Date
  - read: Boolean
  - readAt: Date
- createdAt: Date (Indexed)

**4. Sessions Collection**
- _id: ObjectId
- userId: ObjectId (Foreign Key → Users, Indexed)
- peerId: ObjectId (Foreign Key → Users, Indexed)
- sessionKey: String (Encrypted)
- sessionKeyHash: String (SHA-256)
- ephemeralPublicKeyA: String (Hex)
- ephemeralPublicKeyB: String (Hex)
- status: String (active, expired, revoked)
- createdAt: Date
- expiresAt: Date (Indexed)
- lastUsedAt: Date

**5. Files Collection**
- _id: ObjectId
- ownerId: ObjectId (Foreign Key → Users, Indexed)
- fileName: String (Encrypted)
- fileSize: Number
- mimeType: String (Encrypted)
- fileChecksum: String (SHA-256)
- totalChunks: Number
- uploadStatus: String (uploading, completed, failed)
- uploadedAt: Date
- createdAt: Date (Indexed)

**6. FileChunks Collection**
- _id: ObjectId
- fileId: ObjectId (Foreign Key → Files, Indexed)
- chunkIndex: Number
- ciphertext: String (Encrypted)
- iv: String (Hex)
- authTag: String (Hex)
- chunkChecksum: String (SHA-256)
- uploadedAt: Date

**7. FileShares Collection**
- _id: ObjectId
- fileId: ObjectId (Foreign Key → Files, Indexed)
- ownerId: ObjectId (Foreign Key → Users, Indexed)
- sharedWithUserId: ObjectId (Foreign Key → Users, Indexed)
- permissions: Array (READ, DOWNLOAD, WRITE)
- expiresAt: Date (Indexed)
- revokedAt: Date
- createdAt: Date

**8. AuditLogs Collection**
- _id: ObjectId
- userId: ObjectId (Foreign Key → Users)
- event: String (Indexed)
- category: String (Indexed)
- details: Object
- ipAddress: String
- userAgent: String
- timestamp: Date (Indexed)
- previousHash: String (SHA-256)
- hash: String (SHA-256)

**Indexes:**
- Users: email, createdAt
- Contacts: userId, contactUserId
- Messages: senderId, recipientId, timestamp
- Sessions: userId, peerId, expiresAt
- Files: ownerId, createdAt
- FileChunks: fileId
- FileShares: fileId, sharedWithUserId, expiresAt
- AuditLogs: event, category, timestamp

### 6.2 Mermaid Diagram Script

```mermaid
erDiagram
    USERS ||--o{ CONTACTS : has
    USERS ||--o{ MESSAGES : sends
    USERS ||--o{ MESSAGES : receives
    USERS ||--o{ SESSIONS : initiates
    USERS ||--o{ FILES : owns
    USERS ||--o{ FILESHARES : receives
    FILES ||--o{ FILECHUNKS : contains
    FILES ||--o{ FILESHARES : shared
    USERS ||--o{ AUDITLOGS : performs
    
    USERS {
        objectid _id PK
        string email UK "encrypted"
        string phone "encrypted"
        string name
        string password "hashed"
        string role
        boolean mfaEnabled
        string mfaSecret "encrypted"
        number failedLoginAttempts
        date lastFailedLogin
        date lockedUntil
        date createdAt
        date updatedAt
    }
    
    CONTACTS {
        objectid _id PK
        objectid userId FK
        objectid contactUserId FK
        string status
        date addedAt
        date acceptedAt
    }
    
    MESSAGES {
        objectid _id PK
        objectid senderId FK
        objectid recipientId FK
        string ciphertext "encrypted"
        string iv
        string authTag
        string signature
        number sequenceNumber
        string nonce
        date timestamp
        object deliveryStatus
        date createdAt
    }
    
    SESSIONS {
        objectid _id PK
        objectid userId FK
        objectid peerId FK
        string sessionKey "encrypted"
        string sessionKeyHash
        string ephemeralPublicKeyA
        string ephemeralPublicKeyB
        string status
        date createdAt
        date expiresAt
        date lastUsedAt
    }
    
    FILES {
        objectid _id PK
        objectid ownerId FK
        string fileName "encrypted"
        number fileSize
        string mimeType "encrypted"
        string fileChecksum
        number totalChunks
        string uploadStatus
        date uploadedAt
        date createdAt
    }
    
    FILECHUNKS {
        objectid _id PK
        objectid fileId FK
        number chunkIndex
        string ciphertext "encrypted"
        string iv
        string authTag
        string chunkChecksum
        date uploadedAt
    }
    
    FILESHARES {
        objectid _id PK
        objectid fileId FK
        objectid ownerId FK
        objectid sharedWithUserId FK
        array permissions
        date expiresAt
        date revokedAt
        date createdAt
    }
    
    AUDITLOGS {
        objectid _id PK
        objectid userId FK
        string event
        string category
        object details
        string ipAddress
        string userAgent
        date timestamp
        string previousHash
        string hash
    }
```

### 6.3 ASCII Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    MONGODB DATABASE SCHEMA                       │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────┐
│     USERS        │
├──────────────────┤
│ _id (PK)         │
│ email (UK)       │
│ phone            │
│ name             │
│ password         │
│ role             │
│ mfaEnabled       │
│ mfaSecret        │
│ failedAttempts   │
│ lockedUntil      │
│ createdAt        │
└────────┬─────────┘
         │
    ┌────┴─────┬──────────┬──────────┬──────────┬──────────┐
    │           │          │          │          │          │
    ▼           ▼          ▼          ▼          ▼          ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│CONTACTS│ │MESSAGES│ │SESSIONS│ │ FILES  │ │FILESHARE│AUDIT   │
├────────┤ ├────────┤ ├────────┤ ├────────┤ ├────────┤ │LOGS    │
│_id (PK)│ │_id (PK)│ │_id (PK)│ │_id (PK)│ │_id (PK)│ ├────────┤
│userId  │ │senderId│ │userId  │ │ownerId │ │fileId  │ │_id (PK)│
│contact │ │recipnt │ │peerId  │ │fileName│ │ownerId │ │userId  │
│UserId  │ │cipher  │ │session │ │fileSize│ │shared  │ │event   │
│status  │ │iv      │ │Key     │ │mime    │ │WithUser│ │details │
│addedAt │ │authTag │ │ephemer │ │checksum│ │permiss │ │ipAddr  │
│accepted│ │sig     │ │alKeys  │ │chunks  │ │expires │ │time    │
│        │ │seqNum  │ │status  │ │status  │ │revoked │ │hash    │
│        │ │nonce   │ │created │ │created │ │created │ │        │
│        │ │time    │ │expires │ │        │ │        │ │        │
│        │ │delivery│ │lastUsed│ │        │ │        │ │        │
│        │ │status  │ │        │ │        │ │        │ │        │
└────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘
    │           │          │          │          │          │
    └───────────┴──────────┴──────────┴──────────┴──────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │ FILECHUNKS   │
                    ├──────────────┤
                    │ _id (PK)     │
                    │ fileId (FK)  │
                    │ chunkIndex   │
                    │ ciphertext   │
                    │ iv           │
                    │ authTag      │
                    │ checksum     │
                    │ uploadedAt   │
                    └──────────────┘

RELATIONSHIPS:
- Users → Contacts (1:Many)
- Users → Messages (1:Many) - as sender and receiver
- Users → Sessions (1:Many)
- Users → Files (1:Many)
- Users → FileShares (1:Many) - as receiver
- Users → AuditLogs (1:Many)
- Files → FileChunks (1:Many)
- Files → FileShares (1:Many)

INDEXES:
- Users: email, createdAt
- Contacts: userId, contactUserId
- Messages: senderId, recipientId, timestamp
- Sessions: userId, peerId, expiresAt
- Files: ownerId, createdAt
- FileChunks: fileId
- FileShares: fileId, sharedWithUserId, expiresAt
- AuditLogs: event, category, timestamp
```

---

## 7. How to Generate These Diagrams

### 7.1 Using Mermaid

**Option 1: Online Editor**
1. Go to https://mermaid.live
2. Copy the Mermaid script from this document
3. Paste into the editor
4. Export as PNG/SVG

**Option 2: In Markdown**
```markdown
\`\`\`mermaid
[paste diagram script here]
\`\`\`
```

**Option 3: Using Mermaid CLI**
```bash
npm install -g @mermaid-js/mermaid-cli
mmdc -i diagram.mmd -o diagram.png
```

### 7.2 Using ASCII Art Tools

**Option 1: Manual Creation**
- Use the ASCII diagrams as reference
- Edit in any text editor
- Copy to documentation

**Option 2: ASCII Art Generators**
- https://www.asciiflow.com/
- https://www.figlet.org/

### 7.3 Using Draw.io

**Option 1: Online**
1. Go to https://draw.io
2. Create new diagram
3. Use shapes and connectors
4. Reference the textual descriptions

**Option 2: Desktop**
- Download Draw.io desktop app
- Create diagrams offline
- Export as PNG/SVG/PDF

---

## Conclusion

This document provides:
- ✅ Detailed textual descriptions of all diagrams
- ✅ Mermaid scripts for automatic generation
- ✅ ASCII art for text-based documentation
- ✅ Step-by-step instructions for creating diagrams
- ✅ Multiple tools and options for diagram generation

All diagrams can be generated using the provided scripts and descriptions.

---

**Document Version:** 1.0  
**Last Updated:** December 3, 2025
