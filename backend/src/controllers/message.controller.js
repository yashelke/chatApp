// import Message from "../models/message.model.js";
// import User from "../models/user.model.js";
// import cloudinary from "../lib/cloudinary.js";
// import { getReceiverSocketId, io } from "../lib/socket.js";



// //  we need to fetch all users except us

// export const getUsersForSidebar = async (req, res) =>
// {
//     try{
//         const loggedInUserId = req.user._id;

//         const filteredUsers = await User.find({_id: {$ne: loggedInUserId}}).select("-password");

//         res.status(200).json(filteredUsers);



//     }
//     catch(error){
//         console.error("Error in getUsersForSidebar controller:", error);
//         res.status(500).json({
//             message:"Internal Server Error.",
//         });
//     }
// }


// export const getMessages = async (req, res) =>{

//     try{

//         const { id: userToChatId } = req.params;

//         const myId = req.user._id;

//         const messages = await Message.find({
//             $or:[
//                 {senderId: myId, receiverId: userToChatId},
//                 {senderId: userToChatId, receiverId: myId},

//             ]
//         })

//         res.status(200).json(messages);

//     }
//     catch(error)
//     {
//         console.error("Error in getMessages controller:", error);
//         res.status(500).json({
//             message:"Internal Server Error.",
//         }); 
//     }
// }


// export const sendMessage = async (req, res) =>
// {
//     try{

//         const { text, image } = req.body;
//         const { id: receiverId } = req.params;
//         const senderId = req.user._id;

//         let imageUrl;

//         if(image){
//             // upload base64 image to cloudinary.

//             const uploadResponse = await cloudinary.uploader.upload(image);
//             imageUrl = uploadResponse.secure_url;
//         }
//         const newMessage = new Message({
//             senderId,
//             receiverId,
//             text,
//             image: imageUrl,
//         });

//         await newMessage.save();

      
// // real-time notification to receiver about new message using socket.io

// // this is only for private 1-1 chat. 


//                 const receiverSocketId = getReceiverSocketId(receiverId);
//                 if (receiverSocketId) {
//                         io.to(receiverSocketId).emit("newMessage: ", newMessage);
//                 }


//           res.status(201).json(newMessage);

//     }
//     catch(error)
//     {
//         console.error("Error in sendMessage controller:", error);   
//         res.status(500).json({ 
//             message:"Internal Server Error.",
//         });
//     }
// }



import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getUserSocketIds, io } from "../lib/socket.js";

const emitStatusUpdate = (message) => {
  const payload = {
    messageId: String(message._id),
    status: message.status,
    deliveredAt: message.deliveredAt,
    seenAt: message.seenAt,
  };

  const receiverSocketIds = getUserSocketIds(message.receiverId);
  const senderSocketIds = getUserSocketIds(message.senderId);

  receiverSocketIds.forEach((socketId) => {
    io.to(socketId).emit("messageStatusUpdated", payload);
  });

  senderSocketIds.forEach((socketId) => {
    io.to(socketId).emit("messageStatusUpdated", payload);
  });
};

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const pendingDelivered = await Message.find({
      senderId: userToChatId,
      receiverId: myId,
      status: "sent",
    }).select("_id senderId receiverId");

    if (pendingDelivered.length > 0) {
      const messageIds = pendingDelivered.map((message) => message._id);
      const deliveredAt = new Date();

      await Message.updateMany(
        { _id: { $in: messageIds } },
        { $set: { status: "delivered", deliveredAt } }
      );

      pendingDelivered.forEach((message) => {
        emitStatusUpdate({
          ...message.toObject(),
          status: "delivered",
          deliveredAt,
          seenAt: null,
        });
      });
    }

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
      status: "sent",
    });

    await newMessage.save();

    const receiverSocketIds = getUserSocketIds(receiverId);
    receiverSocketIds.forEach((socketId) => {
      io.to(socketId).emit("newMessage", newMessage);
    });

    const senderSocketIds = getUserSocketIds(senderId);
    senderSocketIds.forEach((socketId) => {
      io.to(socketId).emit("newMessage", newMessage);
    });

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("Error in sendMessage controller: ", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const markMessagesAsSeen = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const messagesToMarkSeen = await Message.find({
      senderId: userToChatId,
      receiverId: myId,
      status: { $ne: "seen" },
    }).select("_id senderId receiverId");

    if (messagesToMarkSeen.length === 0) {
      return res.status(200).json({ updatedMessageIds: [] });
    }

    const messageIds = messagesToMarkSeen.map((message) => message._id);
    const now = new Date();

    await Message.updateMany(
      { _id: { $in: messageIds } },
      {
        $set: {
          status: "seen",
          seenAt: now,
          deliveredAt: now,
        },
      }
    );

    messagesToMarkSeen.forEach((message) => {
      emitStatusUpdate({
        ...message.toObject(),
        status: "seen",
        deliveredAt: now,
        seenAt: now,
      });
    });

    res.status(200).json({
      updatedMessageIds: messageIds.map(String),
      seenAt: now,
      deliveredAt: now,
    });
  } catch (error) {
    console.log("Error in markMessagesAsSeen controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUnreadCounts = async (req, res) => {
  try {
    const myId = req.user._id;

    const unreadCounts = await Message.aggregate([
      {
        $match: {
          receiverId: myId,
          status: { $ne: "seen" },
        },
      },
      {
        $group: {
          _id: "$senderId",
          count: { $sum: 1 },
        },
      },
    ]);

    const byUserId = unreadCounts.reduce((accumulator, item) => {
      accumulator[String(item._id)] = item.count;
      return accumulator;
    }, {});

    res.status(200).json(byUserId);
  } catch (error) {
    console.log("Error in getUnreadCounts controller:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};