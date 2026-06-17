import { Router } from 'express';
import { db } from '../services/DatabaseService';
import type { ApiResponse, Message, Conversation } from '../../shared/types';

const router = Router();

router.get('/conversations', (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({
        success: false,
        error: '缺少用户ID',
      } as ApiResponse<null>);
    }

    const conversations = db.getConversations(userId);

    const response: ApiResponse<any[]> = {
      success: true,
      data: conversations,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取会话列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/:conversationId', (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        error: '缺少会话ID',
      } as ApiResponse<null>);
    }

    const messages = db.getMessagesByConversation(conversationId);

    const response: ApiResponse<Message[]> = {
      success: true,
      data: messages,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取消息列表失败',
    } as ApiResponse<null>);
  }
});

router.get('/', (req, res) => {
  try {
    const { conversationId, userId } = req.query;

    if (!conversationId || typeof conversationId !== 'string') {
      return res.status(400).json({
        success: false,
        error: '缺少会话ID',
      } as ApiResponse<null>);
    }

    const messages = db.getMessagesByConversation(conversationId);

    if (userId && typeof userId === 'string') {
      db.markMessagesAsRead(conversationId, userId);
    }

    const response: ApiResponse<Message[]> = {
      success: true,
      data: messages,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取消息列表失败',
    } as ApiResponse<null>);
  }
});

router.post('/', (req, res) => {
  try {
    const { senderId, senderName, receiverId, receiverName, content } = req.body;

    if (!senderId || !senderName || !receiverId || !receiverName || !content) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      } as ApiResponse<null>);
    }

    const message = db.sendMessage(senderId, senderName, receiverId, receiverName, content);

    const response: ApiResponse<Message> = {
      success: true,
      data: message,
      message: '消息发送成功',
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '发送消息失败',
    } as ApiResponse<null>);
  }
});

export default router;
