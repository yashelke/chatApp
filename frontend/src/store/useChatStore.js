// import { create } from "zustand";
// import { axiosInstance } from "../lib/axios.js";
// import toast from "react-hot-toast";
// import { useAuthStore } from "./useAuthStore.js";


// export const useChatStore = create((set, get) => ({

//     messages: [],
//     users:[],
//     selectedUser: null,
//     isUsersLoading: false,
//     isMessagesLoading: false,



//     getUsers : async() => {
//         set({isUsersLoading: true});

//         try{

//             const res =await axiosInstance.get("/messages/users");
//             set({users: res.data});


//         }
//         catch(error)
//         {
//          toast.error(error.response?.data?.message || "Failed to fetch users");
//          console.log("Error in getUsers: ", error);


//         }
//         finally{
//             set({isUsersLoading: false});
//         }
//     },



//     getMessages: async(userId) => {
//         set({isMessagesLoading: true});
//         try{
//             const res = await axiosInstance.get(`/messages/${userId}`);
//             set({messages: res.data});

//         }
//         catch(error)
//         {
//             toast.error(error.response?.data?.message || "Failed to fetch messages");
//             console.log("Error in getMessages: ", error);
//         }
//         finally{
//             set({isMessagesLoading: false});
//         }
//     },

//     sendMessage: async (messageData) => {
//         const { selectedUser, messages } = get();
//         if (!selectedUser?._id) return;

//         try {
//             const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
//             set({ messages: [...messages, res.data] });
//         } catch (error) {
//             toast.error(error.response?.data?.message || "Failed to send message");
//             console.log("Error in sendMessage: ", error);
//             throw error;
//         }
//     },

//     subscribeToMessages: () => {
//         const { selectedUser } = get();
//         if (!selectedUser?._id) return;

//         const socket = useAuthStore.getState().socket;
//         if (!socket) return;

//         socket.on("newMessage", (newMessage) => {
//             if (newMessage.senderId !== selectedUser._id) return;

//             set({ messages: [...get().messages, newMessage] });
//         });
//     },

//     unsubscribeFromMessages: () => {
//         const socket = useAuthStore.getState().socket;
//         if (!socket) return;

//         socket.off("newMessage");
//     },


//     // todo: 
//     setSelectedUser: (selectedUser) => set({selectedUser}),
// }));


// import { create } from "zustand";
// import toast from "react-hot-toast";
// import { axiosInstance } from "../lib/axios.js";
// import { useAuthStore } from "./useAuthStore.js";

// export const useChatStore = create((set, get) => ({
//   messages: [],
//   users: [],
//   selectedUser: null,
//   isUsersLoading: false,
//   isMessagesLoading: false,

//   getUsers: async () => {
//     set({ isUsersLoading: true });
//     try {
//       const res = await axiosInstance.get("/messages/users");
//       set({ users: res.data });
//     } catch (error) {
//       toast.error(error.response.data.message);
//     } finally {
//       set({ isUsersLoading: false });
//     }
//   },

//   getMessages: async (userId) => {
//     set({ isMessagesLoading: true });
//     try {
//       const res = await axiosInstance.get(`/messages/${userId}`);
//       set({ messages: res.data });
//     } catch (error) {
//       toast.error(error.response.data.message);
//     } finally {
//       set({ isMessagesLoading: false });
//     }
//   },
//   sendMessage: async (messageData) => {
//     const { selectedUser, messages } = get();
//     try {
//       const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
//       set({ messages: [...messages, res.data] });
//     } catch (error) {
//       toast.error(error.response.data.message);
//     }
//   },

//   subscribeToMessages: () => {
//     const { selectedUser } = get();
//     if (!selectedUser) return;

//     const socket = useAuthStore.getState().socket;
//     if (!socket) return;

//     socket.on("newMessage", (newMessage) => {
//       const isMessageSentFromSelectedUser = newMessage.senderId === selectedUser._id;
//       if (!isMessageSentFromSelectedUser) return;

//       set({
//         messages: [...get().messages, newMessage],
//       });
//     });
//   },

//   unsubscribeFromMessages: () => {
//     const socket = useAuthStore.getState().socket;
//     if (!socket) return;

//     socket.off("newMessage");
//   },

//   setSelectedUser: (selectedUser) => set({ selectedUser }),
// }));

import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

const isSameConversationMessage = (message, selectedUserId, authUserId) => {
  const senderId = String(message.senderId);
  const receiverId = String(message.receiverId);

  return (
    (senderId === String(selectedUserId) && receiverId === String(authUserId)) ||
    (senderId === String(authUserId) && receiverId === String(selectedUserId))
  );
};

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  unreadCounts: {},
  messageListener: null,
  statusListener: null,
  unreadListener: null,
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  getUnreadCounts: async () => {
    try {
      const res = await axiosInstance.get("/messages/unread-counts");
      set({ unreadCounts: res.data || {} });
    } catch (error) {
      console.log("Error in getUnreadCounts:", error);
    }
  },

  markMessagesAsSeen: async (userId) => {
    try {
      const res = await axiosInstance.post(`/messages/seen/${userId}`);
      const { updatedMessageIds = [], seenAt, deliveredAt } = res.data || {};

      set((state) => ({
        messages: state.messages.map((message) => {
          if (!updatedMessageIds.includes(String(message._id))) return message;

          return {
            ...message,
            status: "seen",
            seenAt,
            deliveredAt,
          };
        }),
        unreadCounts: {
          ...state.unreadCounts,
          [String(userId)]: 0,
        },
      }));
    } catch (error) {
      console.log("Error in markMessagesAsSeen:", error);
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set((state) => {
        const alreadyExists = state.messages.some(
          (message) => String(message._id) === String(res.data._id)
        );

        if (alreadyExists) return state;

        return {
          messages: [...state.messages, res.data],
        };
      });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;
    const authUserId = useAuthStore.getState().authUser?._id;
    if (!socket || !authUserId) return;

    const { messageListener, statusListener } = get();
    if (messageListener) {
      socket.off("newMessage", messageListener);
    }
    if (statusListener) {
      socket.off("messageStatusUpdated", statusListener);
    }

    const onNewMessage = (newMessage) => {
      if (!isSameConversationMessage(newMessage, selectedUser._id, authUserId)) {
        return;
      }

      const isIncomingMessage = String(newMessage.receiverId) === String(authUserId);

      if (isIncomingMessage) {
        socket.emit("message:delivered", { messageId: newMessage._id });
        socket.emit("message:seen", { messageId: newMessage._id });
      }

      set((state) => {
        const alreadyExists = state.messages.some(
          (message) => String(message._id) === String(newMessage._id)
        );

        if (alreadyExists) return state;

        return {
          messages: [...state.messages, newMessage],
        };
      });
    };

    const onStatusUpdated = (statusUpdate) => {
      set((state) => ({
        messages: state.messages.map((message) => {
          if (String(message._id) !== String(statusUpdate.messageId)) {
            return message;
          }

          return {
            ...message,
            status: statusUpdate.status,
            deliveredAt: statusUpdate.deliveredAt,
            seenAt: statusUpdate.seenAt,
          };
        }),
      }));
    };

    socket.on("newMessage", onNewMessage);
    socket.on("messageStatusUpdated", onStatusUpdated);

    set({ messageListener: onNewMessage, statusListener: onStatusUpdated });
  },

  subscribeToUnreadCounts: () => {
    const socket = useAuthStore.getState().socket;
    const authUserId = useAuthStore.getState().authUser?._id;
    if (!socket || !authUserId) return;

    const { unreadListener } = get();
    if (unreadListener) {
      socket.off("newMessage", unreadListener);
    }

    const onUnreadMessage = (newMessage) => {
      const isIncomingMessage = String(newMessage.receiverId) === String(authUserId);
      if (!isIncomingMessage) return;

      const selectedUserId = get().selectedUser?._id;
      const fromActiveChat = String(selectedUserId) === String(newMessage.senderId);

      if (fromActiveChat) return;

      set((state) => {
        const senderId = String(newMessage.senderId);
        const currentCount = Number(state.unreadCounts[senderId] || 0);

        return {
          unreadCounts: {
            ...state.unreadCounts,
            [senderId]: currentCount + 1,
          },
        };
      });
    };

    socket.on("newMessage", onUnreadMessage);
    set({ unreadListener: onUnreadMessage });
  },

  unsubscribeFromUnreadCounts: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    const { unreadListener } = get();
    if (unreadListener) {
      socket.off("newMessage", unreadListener);
    }

    set({ unreadListener: null });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    const { messageListener, statusListener } = get();

    if (messageListener) {
      socket.off("newMessage", messageListener);
    }

    if (statusListener) {
      socket.off("messageStatusUpdated", statusListener);
    }

    set({ messageListener: null, statusListener: null });
  },

  setSelectedUser: (selectedUser) =>
    set((state) => ({
      selectedUser,
      unreadCounts: selectedUser
        ? {
            ...state.unreadCounts,
            [String(selectedUser._id)]: 0,
          }
        : state.unreadCounts,
    })),
}));