import React from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectIsChatOpen, openChat } from '../../store/slices/chatSlice';
import { useMobile } from '../../lib/useMobile';
import { pushAnalyticsEvent } from '../../lib/analytics';
import { useChatDescription } from '@/hooks/useChatDescription';
import Stars from '../Stars';
import './chatButton.css';

const MobileComponent = () => <Stars className="chat-button-icon" />;

interface DesktopComponentProps {
    chatDescription: string;
}

const DesktopComponent: React.FC<DesktopComponentProps> = ({ chatDescription }) => {
    return (
        <>
            <Stars className="chat-button-icon" />
            <span className="gradient-text">
                {chatDescription}
            </span>
        </>
    );
};


const ChatButton: React.FC = () => {
    const dispatch = useAppDispatch();
    const isChatOpen = useAppSelector(selectIsChatOpen);
    const { hasConversation, chatDescription } = useChatDescription();
    const isMobile = useMobile();

    // The launcher is never `disabled`: a disabled button cannot take focus
    // back when the dialog closes, so focus would fall to <body>. While the
    // chat is open the modal dialog makes the page inert anyway; aria-disabled
    // keeps the state announced and this guard keeps a stray click inert.
    const handleToggleChat = () => {
        if (isChatOpen) {
            return;
        }
        if (hasConversation) {
            pushAnalyticsEvent('conversation_resumed');
        }
        pushAnalyticsEvent("opened", "button");
        dispatch(openChat());
    };

    if (isMobile) {
        return (
            <button
                onClick={handleToggleChat}
                className={`chat-button-mobile ${isChatOpen ? 'chat-button-disabled' : ''}`}
                aria-disabled={isChatOpen}
                aria-label={chatDescription}
            >
                <MobileComponent />
            </button>
        );
    }

    return (
        <div className="button-border">
            <button
                onClick={handleToggleChat}
                className={`gradient-button ${isChatOpen ? 'chat-button-disabled' : ''}`}
                aria-disabled={isChatOpen}
            >
                <DesktopComponent chatDescription={chatDescription} />
            </button>
        </div>
    );
};

export default ChatButton;
