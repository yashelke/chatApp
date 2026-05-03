import { useChatStore } from "../store/useChatStore.js";
import { useEffect } from "react";

import ChatHeader from "./ChatHeader.jsx";
import MessageInput from "./MessageInput.jsx";
import MessageSkeleton from "./skeletons/MessageSkeleton.jsx";
import { useAuthStore } from "../store/useAuthStore.js";
import { formatMessageTime } from "../lib/utils.js";

const normalizeId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && value._id) return String(value._id);
  return String(value);
};

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    markMessagesAsSeen,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { authUser } = useAuthStore();

  useEffect(() => {
    getMessages(selectedUser._id);

    subscribeToMessages();

    return () => unsubscribeFromMessages();
  }, [
    selectedUser._id,
    getMessages,
    subscribeToMessages,
    unsubscribeFromMessages,
  ]);

  useEffect(() => {
    if (!selectedUser?._id || messages.length === 0) return;

    const hasUnreadFromSelectedUser = messages.some((message) => {
      const isFromSelectedUser = normalizeId(message.senderId) === normalizeId(selectedUser._id);
      return isFromSelectedUser && message.status !== "seen";
    });

    if (hasUnreadFromSelectedUser) {
      markMessagesAsSeen(selectedUser._id);
    }
  }, [messages, selectedUser?._id, markMessagesAsSeen]);

  const renderMessageStatus = (status) => {
    if (status === "seen") {
      return <span className="text-sky-400">✓✓</span>;
    }

    if (status === "delivered") {
      return <span className="text-zinc-400">✓✓</span>;
    }

    return <span className="text-zinc-400">✓</span>;
  };

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => {
            const isOwnMessage =
              normalizeId(message.senderId) === normalizeId(authUser?._id);

            return (
              <div
                key={message._id}
                className={`chat ${isOwnMessage ? "chat-end" : "chat-start"}`}
              >
                <div className=" chat-image avatar">
                  <div className="size-10 rounded-full border">
                    <img
                      src={
                        isOwnMessage
                          ? authUser?.profilePic || "/avatar.png"
                          : selectedUser.profilePic || "/avatar.png"
                      }
                      alt="profile pic"
                    />
                  </div>
                </div>
                <div className="chat-header mb-1">
                  <time className="text-xs opacity-50 ml-1">
                    {formatMessageTime(message.createdAt)}
                  </time>
                </div>
                <div className="chat-bubble flex flex-col">
                  {message.image && (
                    <img
                      src={message.image}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.text && <p>{message.text}</p>}
                </div>
                {isOwnMessage && (
                  <div className="chat-footer opacity-60 text-xs mt-1">
                    {renderMessageStatus(message.status)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <MessageInput />
      </div>
    </>
  );
};
export default ChatContainer;
