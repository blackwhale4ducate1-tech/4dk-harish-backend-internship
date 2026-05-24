# Real-Time Chat Server API & Socket Events Reference

This document details the REST API endpoints and Socket.io real-time event interfaces for the Chat Server.

---

## 🔐 REST API Endpoints

### Authentication Endpoints

#### 1. Register User
- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Request Body (JSON)**:
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!",
    "name": "Jane Doe"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Registered successfully.",
    "data": {
      "user": {
        "id": "664f3312a02b331000000001",
        "email": "user@example.com",
        "name": "Jane Doe"
      }
    }
  }
  ```

#### 2. Login User
- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Request Body (JSON)**:
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Logged in successfully.",
    "data": {
      "user": {
        "id": "664f3312a02b331000000001",
        "email": "user@example.com",
        "name": "Jane Doe"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

---

### Room & Message Endpoints (Requires `Authorization: Bearer <token>` Header)

#### 3. List Rooms
Fetches all public rooms and the private rooms/DMs of which the authenticated user is a member.
- **URL**: `/api/rooms`
- **Method**: `GET`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Rooms list retrieved successfully.",
    "data": {
      "rooms": [
        {
          "_id": "664f3312a02b331000000005",
          "name": "General Lounge",
          "type": "public",
          "members": [
            { "id": "664f3312a02b331000000001", "name": "Jane Doe", "email": "user@example.com" }
          ],
          "createdAt": "2026-05-23T22:15:00.000Z"
        }
      ]
    }
  }
  ```

#### 4. Create Room
- **URL**: `/api/rooms`
- **Method**: `POST`
- **Request Body (JSON)**:
  ```json
  {
    "name": "Development Channel",
    "type": "public",
    "members": []
  }
  ```
  *Note*: For DMs, specify `type: "dm"` and exactly 1 member ID in the `members` array (the DM creator is added automatically, building a 2-member DM).
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Room created successfully.",
    "data": {
      "room": {
        "_id": "664f3312a02b331000000006",
        "name": "Development Channel",
        "type": "public",
        "members": [
          { "_id": "664f3312a02b331000000001", "name": "Jane Doe", "email": "user@example.com" }
        ],
        "createdAt": "2026-05-23T22:20:00.000Z"
      }
    }
  }
  ```

#### 5. Get Room Message History (Cursor-based Pagination)
- **URL**: `/api/rooms/:id/messages`
- **Method**: `GET`
- **Query Parameters**:
  - `cursor`: ISO date-string of the oldest loaded message (optional).
  - `limit`: Number of records to return (default: `20`).
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Messages history retrieved.",
    "data": {
      "messages": [
        {
          "id": "664f3312a02b331000000010",
          "roomId": "664f3312a02b331000000005",
          "senderId": "664f3312a02b331000000001",
          "content": "Hello World!",
          "type": "text",
          "reactions": [],
          "isDeleted": false,
          "readBy": [],
          "createdAt": "2026-05-23T22:15:30.000Z"
        }
      ],
      "nextCursor": "2026-05-23T22:15:30.000Z",
      "hasMore": false
    }
  }
  ```

#### 6. Edit Message (Own messages only)
- **URL**: `/api/messages/:id`
- **Method**: `PATCH`
- **Request Body (JSON)**:
  ```json
  {
    "content": "Hello World! (Edited)"
  }
  ```
- **Response (200 OK)**:
  - *Broadcasts `message_updated` socket event to room members.*
  ```json
  {
    "success": true,
    "message": "Message updated successfully.",
    "data": {
      "message": {
        "id": "664f3312a02b331000000010",
        "roomId": "664f3312a02b331000000005",
        "senderId": "664f3312a02b331000000001",
        "content": "Hello World! (Edited)",
        "type": "text",
        "reactions": [],
        "isDeleted": false,
        "createdAt": "2026-05-23T22:15:30.000Z",
        "updatedAt": "2026-05-23T22:25:00.000Z"
      }
    }
  }
  ```

#### 7. Soft Delete Message (Own messages only)
Marks the message as deleted in the database and updates the text value.
- **URL**: `/api/messages/:id`
- **Method**: `DELETE`
- **Response (200 OK)**:
  - *Broadcasts `message_updated` socket event to room members.*
  ```json
  {
    "success": true,
    "message": "Message soft-deleted successfully.",
    "data": {
      "message": {
        "id": "664f3312a02b331000000010",
        "roomId": "664f3312a02b331000000005",
        "senderId": "664f3312a02b331000000001",
        "content": "This message was deleted.",
        "type": "text",
        "reactions": [],
        "isDeleted": true,
        "createdAt": "2026-05-23T22:15:30.000Z",
        "updatedAt": "2026-05-23T22:26:00.000Z"
      }
    }
  }
  ```

#### 8. Upload File / Image
- **URL**: `/api/upload`
- **Method**: `POST`
- **Request Body (Multipart Form-Data)**:
  - `file`: Attachment binary file.
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "File uploaded successfully.",
    "data": {
      "url": "http://localhost:3000/uploads/file-1779555197814-23948.png",
      "mimetype": "image/png",
      "filename": "file-1779555197814-23948.png",
      "size": 45129
    }
  }
  ```

---

## ⚡ Socket.io Real-Time Events Schema

Socket.io connections require a valid JWT token during handshake authentication:
```javascript
const socket = io("http://localhost:3000", {
  auth: { token: "your_jwt_token" }
});
```

### Client → Server Events

| Event Name | Parameter payload | Description |
| :--- | :--- | :--- |
| `join_room` | `roomId` (String) | Add socket client connection to a room namespace. |
| `leave_room` | `roomId` (String) | Remove socket client connection from a room namespace. |
| `send_message` | `{ roomId, content, type }` | Send a message (`type` is either `'text'`, `'image'`, or `'file'`). |
| `typing_start` | `roomId` (String) | User starts typing. |
| `typing_stop` | `roomId` (String) | User stops typing. |
| `message_read` | `{ roomId, timestamp }` | Mark all messages in room sent before `timestamp` as read. |
| `react_message` | `{ messageId, emoji }` | Apply reaction to a message. Send empty emoji string to remove. |

### Server → Client Events

| Event Name | Parameter payload | Description |
| :--- | :--- | :--- |
| `new_message` | Message JSON object | Emitted to room members when a new message is successfully saved. |
| `user_joined` | `{ userId, name }` | Emitted when a user joins the room. |
| `user_left` | `{ userId, name }` | Emitted when a user leaves the room. |
| `users_typing` | `{ roomId, userId, name, isTyping }` | Real-time broadcast of room typing indicator status. |
| `presence_update`| `{ userId, status }` | Emitted when a user goes `online` or `offline`. |
| `message_updated`| Message JSON object | Broadcasts message updates (reactions, edits, or deletes). |
| `error` | `{ message }` | structured error event returned to client. |
