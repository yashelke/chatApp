import express from 'express';
import { protectRoute } from '../middleware/auth.middleware.js';
import {
	getMessages,
	getUnreadCounts,
	getUsersForSidebar,
	markMessagesAsSeen,
	sendMessage,
} from '../controllers/message.controller.js';

const router = express.Router();

// to display all users on the sidebar on frontend..

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/unread-counts", protectRoute, getUnreadCounts);
router.post("/seen/:id", protectRoute, markMessagesAsSeen);
router.get("/:id", protectRoute, getMessages);


// route for sending messages

router.post("/send/:id", protectRoute, sendMessage);



export default router;

