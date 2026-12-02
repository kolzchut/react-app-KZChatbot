import { Errors } from "@/types.ts";
import { useTranslation } from "@/hooks/useTranslation";
import { useChatDescription } from "@/hooks/useChatDescription";
import Input from "../../ui/input/Input.tsx";
import DisclaimerFooter from "./DisclaimerFooter/DisclaimerFooter.tsx";
import SendEnabled from "@/assets/send-enabled.svg";
import SendDisabled from "@/assets/send-disabled.svg";
import "./chatInput.css";


interface ChatInputProps {
    handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
    question: string;
    handleOnMessageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onDeleteHistoryClick?: () => void;
    showHistoryActions?: boolean;
    errors?: Errors;
    disabled?: boolean;
    /**
     * Refuse input but keep the field focusable. Unlike `disabled`, a busy
     * field can still hold focus, so focus can come back to it when the chat
     * dialog it opened closes (kz-mediawiki-main#255).
     */
    busy?: boolean;
    inputRef?: React.RefObject<HTMLInputElement>;
}

const ChatInput = ({ handleSubmit, errors, question, handleOnMessageChange, onDeleteHistoryClick, showHistoryActions = true, disabled, busy = false, inputRef }: ChatInputProps) => {
    const { t } = useTranslation();
    const { hasConversation } = useChatDescription();
    const globalConfigObject = window.KZChatbotConfig;

    return (
        <div className="chat-input-container">
            <form
                onSubmit={handleSubmit}
                className="chat-input-form"
            >
                <Input
                    type="text"
                    name="question"
                    value={question}
                    onChange={handleOnMessageChange}
                    placeholder={hasConversation
                        ? t('continue_conversation_placeholder')
                        : t('question_field')}
                    submitLabel={t('send_button')}
                    submitElement={
                        <div className="chat-input-texts-section">
                            <img src={question ? SendEnabled : SendDisabled} className="chat-input-icon" alt="" aria-hidden="true" />
                        </div>
                    }
                    maxLength={globalConfigObject?.questionCharacterLimit || 150}
                    errors={errors}
                    disabled={disabled}
                    readOnly={busy}
                    aria-disabled={busy || undefined}
                    ref={inputRef}
                />
                <DisclaimerFooter onDeleteHistoryClick={onDeleteHistoryClick} showHistoryActions={showHistoryActions} />
            </form>
        </div>
    )

}

export default ChatInput;
