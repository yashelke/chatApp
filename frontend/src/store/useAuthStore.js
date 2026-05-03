// import { create } from "zustand";
// import { axiosInstance } from "../lib/axios.js";
// import toast from "react-hot-toast";
// import { io } from "socket.io-client";



// const BASE_URL = "http://localhost:5001";



// export const useAuthStore = create((set , get) => ({
//     authUser: null,
//     isSigningUp: false,
//     isLoggingIn: false,
//     isUpdatingProfile: false,
//     isCheckingAuth: true,
//     onlineUsers: [],
//     socket: null,


//     checkAuth: async () => {
//         try {
//             const res = await axiosInstance.get("/auth/check");
//             set({ authUser: res.data });
//             get().connectSocket();
//         } catch (err) {
//             console.log("Error in checkAuth: ", err);
//             set({ authUser: null });
//             get().disconnectSocket();
//         } finally {
//             set({ isCheckingAuth: false });
//         }
//     },

//     // for signup page states
//     signup: async (data) => {
//         set({ isSigningUp: true });

//         try {
//             const res = await axiosInstance.post("/auth/signup", data);

//             set({ authUser: res.data });
//             toast.success("Account created successfully!");

//             get().connectSocket(); // Connect to socket after successful signup
//         } catch (error) {
//             toast.error(error.response?.data?.message || "Signup failed");
//             console.log("Error in signup: ", error);
//         } finally {
//             set({ isSigningUp: false });
//         }
//     },


//     login: async (data) => {
//     set({ isLoggingIn: true });
//     try {
//       const res = await axiosInstance.post("/auth/login", data);
//       set({ authUser: res.data });
//       toast.success("Logged in successfully");

//         get().connectSocket(); // Connect to socket after successful login

//     } catch (error) {
//             toast.error(error.response?.data?.message || "Login failed");
//     } finally {
//       set({ isLoggingIn: false });
//     }
//   },


//     logout: async () => {
//         try {
//             await axiosInstance.post("/auth/logout");
//             toast.success("Logged Out successfully!");
//         } catch (error) {
//             toast.error(error.response?.data?.message || "Logout failed");
//         } finally {
//             // Always tear down client socket on local logout.
//             set({ authUser: null });
//             get().disconnectSocket();
//         }
//     },

// //  update profile pic 

//     updateProfile: async (data) => {
//         set({ isUpdatingProfile: true });

//         try {
//             const res = await axiosInstance.put("/auth/update-profile", data);

//             set({ authUser: res.data });
//             toast.success("Profile updated successfully!");
//         } catch (error) {
//             console.log("Error in updateProfile: ", error);
//             toast.error(error.response?.data?.message || "Profile update failed");
//         } finally {
//             set({ isUpdatingProfile: false });
//         }
//     },

//     connectSocket: () => {
//         const { authUser, socket } = get();

//         if (!authUser) return;

//         if (socket?.connected) return;

//         if (socket && !socket.connected) {
//             socket.connect();
//             return;
//         }

//         const newSocket = io(BASE_URL, {
//             withCredentials: true,
//             transports: ["websocket"],
//             query: {
//                 userId: authUser._id,
//             },
//         });

//         newSocket.on("connect", () => {
//             console.log("Socket connected:", newSocket.id);
//         });

//         newSocket.on("connect_error", (error) => {
//             console.log("Socket connect error:", error.message);
//         });

//         newSocket.on("disconnect", (reason) => {
//             console.log("Socket disconnected:", reason);
//         });

//         newSocket.on("getOnlineUsers", (userIds) => {
//             set({ onlineUsers: userIds });
//         });

//         set({ socket: newSocket });
//     },

//      disconnectSocket: () => {
//           const socket = get().socket;

//           if (socket) {
//             socket.disconnect();
//             socket.off();
//           }

//           set({ socket: null, onlineUsers: [] });

//     },

// }));


import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:5001" : "/";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in checkAuth:", error);
      set({ authUser: null });
      get().disconnectSocket();
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      toast.success("Account created successfully");
      get().connectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      toast.success("Logged in successfully");

      get().connectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      set({ authUser: null });
      toast.success("Logged out successfully");
      get().disconnectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response.data.message);
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const { authUser, socket: existingSocket } = get();
    if (!authUser) return;

    const currentQueryUserId = existingSocket?.io?.opts?.query?.userId;
    const hasUserMismatch =
      existingSocket && String(currentQueryUserId) !== String(authUser._id);

    if (hasUserMismatch) {
      existingSocket.off("getOnlineUsers");
      existingSocket.off("connect_error");
      existingSocket.disconnect();
      set({ socket: null });
    }

    const activeSocket = get().socket;

    if (activeSocket?.connected) return;

    if (activeSocket && !activeSocket.connected) {
      activeSocket.off("getOnlineUsers");
      activeSocket.connect();
      activeSocket.on("getOnlineUsers", (userIds) => {
        set({ onlineUsers: userIds });
      });
      return;
    }

    const socket = io(BASE_URL, {
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
      query: {
        userId: authUser._id,
      },
    });

    socket.on("connect_error", (err) => {
      console.log("Socket connect error:", err.message);
    });

    set({ socket: socket });

    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });
  },
  disconnectSocket: () => {
    const socket = get().socket;
    if (!socket) return;

    socket.off("getOnlineUsers");
    socket.off("connect_error");
    if (socket.connected) socket.disconnect();

    set({ socket: null, onlineUsers: [] });
  },
}));