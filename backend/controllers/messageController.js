const {
    getCaseParticipants,
    createMessage,
    getMessagesForCaseParticipant,
    markReceivedMessagesAsRead
} = require('../models/messageModel');

const { createNotification } = require('../models/notificationModel');

const isValidId = (value) => {
    return Number.isInteger(Number(value)) && Number(value) > 0;
};

const getParticipantsList = (caseParticipants) => {
    return [
        {
            user_id: caseParticipants.client_user_id,
            full_name: caseParticipants.client_name,
            phone: caseParticipants.client_phone,
            role: 'Client'
        },
        {
            user_id: caseParticipants.lawyer_user_id,
            full_name: caseParticipants.lawyer_name,
            phone: caseParticipants.lawyer_phone,
            role: 'Lawyer'
        },
        {
            user_id: caseParticipants.advisor_user_id,
            full_name: caseParticipants.advisor_name,
            phone: caseParticipants.advisor_phone,
            role: 'Advisor'
        }
    ].filter((participant) => participant.user_id);
};

const getAuthorizedParticipants = async (caseId, userId) => {
    const caseParticipants = await getCaseParticipants(caseId);

    if (!caseParticipants) {
        return { error: 'CASE_NOT_FOUND' };
    }

    const participants = getParticipantsList(caseParticipants);
    const isParticipant = participants.some(
        (participant) => participant.user_id === userId
    );

    if (!isParticipant) {
        return { error: 'CASE_ACCESS_DENIED' };
    }

    return { participants };
};

const sendMessageController = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { receiverId, messageText } = req.body;

        if (!isValidId(caseId) || !isValidId(receiverId)) {
            return res.status(400).json({
                message: 'Valid case ID and receiver ID are required'
            });
        }

        if (
            typeof messageText !== 'string' ||
            !messageText.trim() ||
            messageText.trim().length > 5000
        ) {
            return res.status(400).json({
                message: 'Message text must contain 1 to 5000 characters'
            });
        }

        const access = await getAuthorizedParticipants(
            caseId,
            req.user.user_id
        );

        if (access.error === 'CASE_NOT_FOUND') {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (access.error === 'CASE_ACCESS_DENIED') {
            return res.status(403).json({
                message: 'You are not connected to this case'
            });
        }

        const receiverIsParticipant = access.participants.some(
            (participant) => participant.user_id === Number(receiverId)
        );

        if (!receiverIsParticipant || Number(receiverId) === req.user.user_id) {
            return res.status(403).json({
                message: 'Receiver must be another participant in this case'
            });
        }

        const message = await createMessage(
            caseId,
            req.user.user_id,
            receiverId,
            messageText.trim()
        );

        try {
            await createNotification(
                Number(receiverId),
                'New message received',
                `You received a new message from ${message.sender_name}.`,
                'Message',
                Number(caseId),
                `/cases/${caseId}/messages`
            );
        } catch (notificationError) {
            console.error('Message notification error:', notificationError);
        }

        return res.status(201).json({
            message: 'Message sent successfully',
            data: message
        });

    } catch (error) {
        console.error('Send message error:', error);

        return res.status(500).json({ message: 'Failed to send message' });
    }
};

const getCaseMessagesController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const access = await getAuthorizedParticipants(
            caseId,
            req.user.user_id
        );

        if (access.error === 'CASE_NOT_FOUND') {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (access.error === 'CASE_ACCESS_DENIED') {
            return res.status(403).json({
                message: 'You are not connected to this case'
            });
        }

        await markReceivedMessagesAsRead(caseId, req.user.user_id);
        const messages = await getMessagesForCaseParticipant(
            caseId,
            req.user.user_id
        );

        return res.status(200).json({
            message: 'Messages retrieved successfully',
            messages
        });

    } catch (error) {
        console.error('Get messages error:', error);

        return res.status(500).json({ message: 'Failed to retrieve messages' });
    }
};

const getWhatsAppContactsController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const access = await getAuthorizedParticipants(
            caseId,
            req.user.user_id
        );

        if (access.error === 'CASE_NOT_FOUND') {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (access.error === 'CASE_ACCESS_DENIED') {
            return res.status(403).json({
                message: 'You are not connected to this case'
            });
        }

        const contacts = access.participants
            .filter((participant) => participant.user_id !== req.user.user_id)
            .map((participant) => {
                const phoneDigits = String(participant.phone).replace(/\D/g, '');
                const whatsappNumber = phoneDigits.length === 10
                    ? `91${phoneDigits}`
                    : phoneDigits;

                return {
                    user_id: participant.user_id,
                    full_name: participant.full_name,
                    role: participant.role,
                    whatsapp_url: `https://wa.me/${whatsappNumber}`
                };
            });

        return res.status(200).json({
            message: 'WhatsApp contacts retrieved successfully',
            contacts
        });

    } catch (error) {
        console.error('Get WhatsApp contacts error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve WhatsApp contacts'
        });
    }
};

module.exports = {
    sendMessageController,
    getCaseMessagesController,
    getWhatsAppContactsController
};
