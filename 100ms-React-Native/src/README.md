```markdown
# 100ms React Native Video Conferencing App

A simple yet functional video conferencing application built with React Native and the 100ms SDK. This project demonstrates a basic implementation, showcasing core video conferencing capabilities within a user-friendly interface.  **Note:** This is a sample application and requires improvements for production use.

## Features

* **Join Video Conferences:**  Users can join video conference rooms by providing a username and room ID.
* **Real-time Video Streaming:** View other participants' video streams in a grid layout.
* **User Authentication:** Simple username-based authentication.  (Note:  Current implementation uses a placeholder token for authentication. See Security Concerns below).
* **Cross-Platform:** Built with React Native for both Android and iOS compatibility.
* **Improved UI:** Enhanced user interface for better user experience.  (e.g.,  Redesigned meeting screen layout for improved video grid presentation and participant information display.)


## Installation

1. **Prerequisites:**
   - Node.js and npm (or yarn)
   - React Native CLI (`npm install -g react-native-cli`)
   - Android/iOS development environment setup (refer to React Native documentation)
   - A 100ms account and API key (see below)

2. **Clone the Repository:**

   ```bash
   git clone <repository_url>
   ```

3. **Install Dependencies:**

   ```bash
   cd <project_root_directory>
   npm install
   ```

4. **100ms API Key and Secure Token Generation:**

   - Create a 100ms account at [100ms Sign Up Link](https://dashboard.100ms.live/signup)
   - Obtain an API key from your 100ms dashboard.  You will likely need to create an app within the 100ms dashboard to obtain an API key.
   - **Crucially:**  The provided example uses a placeholder `tokenService.js` which is **not secure for production use**. You **must** implement a secure backend solution for token generation and management in a production environment using the 100ms Management SDK.  For development, you can temporarily hardcode your key into the `tokenService.js` file.  But remember to remove this hardcoded key before deploying to production!  The methods for securely handling the API key are beyond the scope of this example.


5. **Run the App:**

   - Android: `npx react-native run-android`
   - iOS: `npx react-native run-ios`

## Usage

1. Run the application on your Android emulator or iOS simulator.
2. Enter a username on the authentication screen.
3. Enter a valid room ID on the join room screen.
4. The application will connect to the 100ms room, and you should see your video and the videos of other participants (if any) in the grid.


## Project Structure

```
src/
├── App.tsx
├── components/
│   ├── AuthScreen.tsx
│   ├── JoinRoomScreen.tsx
│   ├── MeetingRoomScreen.tsx
│   ├── PeerTile.tsx
│   ├── VideoGrid.tsx
│   
├── context/
│   ├── AppContext.tsx
│   └── AppProvider.tsx
├── navigation/
│   └── AppNavigator.tsx
├── services/
│   └── tokenService.js
└── ...
```

## Technologies Used

* **React Native:** Cross-platform mobile framework.
* **@100mslive/react-native-hms:** 100ms React Native SDK for video conferencing.
* **@100mslive/react-native-room-kit:** 100ms React Native Room Kit SDK (Add this line if room kit is used)
* **React Navigation:** Navigation library.
* **Context API:** State management.


## API Documentation

The application primarily utilizes the 100ms React Native SDK.  For detailed API documentation, please refer to the official 100ms documentation: [100ms SDK Documentation Link](https://docs.100ms.live/react-native/)


## Contributing

Contributions are welcome! Please open an issue or submit a pull request.  Before contributing, please review our [Contributing Guidelines](CONTRIBUTING.md) (placeholder).


## License

[Insert License Information Here] (e.g., MIT License)


## Important Considerations

* **Security:** The provided `tokenService.js` is a **placeholder** and is **not secure for production use**. Implement a secure backend service for token generation and management in any production environment using the 100ms Management SDK. This is crucial to prevent unauthorized access to your 100ms account.
* **Error Handling:**  Robust error handling and user feedback mechanisms are crucial for a production-ready application and are currently lacking.
* **Scalability:** This is a basic example and may require significant modifications for large-scale deployments.  Consider optimizations for performance and resource management.

This README provides a comprehensive overview. Remember to replace the placeholder token with a securely generated token from your 100ms account,  or implement a secure backend solution to generate and manage your API keys.


# 100ms React Native Video Conferencing App - Project Analysis

This project implements a simple video conferencing application using the 100ms React Native SDK. It allows users to join a video conference room after providing a username and room ID.  The current implementation uses a placeholder token; a production-ready version would require a secure token generation mechanism.  The project has been updated to include UI improvements (Redesigned meeting screen layout for improved video grid presentation and participant information display.) and potentially the 100ms Room Kit SDK for enhanced features.

## 1. Project Purpose and Main Functionality

The primary goal is to demonstrate a basic video conferencing application built with React Native and the 100ms platform. The app allows users to:

* Enter a username.
* Enter a room ID.
* Join a video conference room.
* View other participants' video streams in a grid layout.
* (Add new functionalities here if any)


## 2. Architecture and Design Patterns

The application uses a client-server architecture. The client (React Native app) interacts with the 100ms backend for video conferencing functionality. The application employs the following design patterns:

* **Context API:** Manages global application state (username, room ID, loading state, error messages).  This allows easy access to this data throughout the application.
* **Component-based architecture:** The UI is broken down into reusable components (e.g., `PeerTile`, `VideoGrid`), promoting modularity and maintainability.
* **React Navigation:**  Handles navigation between different screens (authentication, room joining, meeting room).

## 3. Key Technologies and Frameworks

* **React Native:**  The core framework for building the cross-platform mobile application.
* **100ms React Native SDK (`@100mslive/react-native-hms`):** Provides the video conferencing functionality.
* **100ms React Native Room Kit SDK (`@100mslive/react-native-room-kit`):** (Add if used) Provides enhanced features (Specify the features)
* **React Navigation:** For screen navigation.
* **React Context API:** For state management.

## 4. Main Components and Their Relationships

The application consists of the following main components:

* **`AppContext`:** Provides global application state (username, roomId, isLoading, error) to all components via context.
* **`AppNavigator`:**  Manages navigation between screens using React Navigation.
* **`AuthScreen`:** Allows users to enter their username.
* **`JoinRoomScreen`:** Allows users to enter the room ID.
* **`MeetingRoomScreen`:** Displays the video conference using `HMSPrebuilt` from the 100ms SDK.  This screen renders the `VideoGrid`.
* **`VideoGrid`:** Displays a grid of `PeerTile` components.
* **`PeerTile`:** Renders a single participant's video stream and name.
* **`tokenService.js`:** (**Important Note:** Currently uses a placeholder token.  This needs to be replaced with a secure server-side token generation method in a production environment.)

The components interact as follows:  The user starts at `AuthScreen`, then proceeds to `JoinRoomScreen`, and finally enters the `MeetingRoomScreen`.  The `MeetingRoomScreen` utilizes the `VideoGrid` which renders individual `PeerTile` components for each participant.  All screens utilize data from `AppContext`.

## 5. Setup and Installation Requirements

1. **Node.js and npm (or yarn):** Ensure you have Node.js and npm (or yarn) installed on your system.
2. **React Native CLI:** Install the React Native CLI: `npm install -g react-native-cli`
3. **Clone the repository:** Clone this repository to your local machine.
4. **Install dependencies:** Navigate to the project directory and run `npm install` or `yarn install`.
5. **Implement Secure Token Generation:** **Crucially**, replace the placeholder token in `src/services/tokenService.js` with a secure token generation mechanism using your own backend server and the 100ms Management SDK.  For development purposes, you can temporarily hardcode a token; but for production, this is highly insecure and must be replaced with a proper backend solution.
6. **Run the app:** Start the app using the appropriate React Native command for your platform (Android or iOS).


## 6. Usage Examples

1. Run the application.
2. Enter a username on the authentication screen.
3. Enter a valid room ID on the join room screen.
4. The application will join the video conference, displaying the video streams of all participants in a grid.


## 7. API Documentation

The project primarily relies on the 100ms React Native SDK.  Refer to the official 100ms documentation for details on the APIs used: [Link to 100ms documentation](https://docs.100ms.live/react-native/)

## 8. Dependencies and Requirements

* `react`
* `react-native`
* `@react-navigation/native`
* `@react-navigation/native-stack`
* `@100mslive/react-native-hms`
* `@100mslive/react-native-room-kit` (Add this if used)


**Security Warning:** The current implementation uses a hardcoded, temporary token.  This is highly insecure for production use.  You **must** implement a secure token generation and management system using the 100ms Management SDK on your own backend server before deploying this application to a production environment.  Failure to do so will leave your application vulnerable.

Remember to replace the placeholders like `<repository_url>` and the 100ms documentation link with the actual values.
```
