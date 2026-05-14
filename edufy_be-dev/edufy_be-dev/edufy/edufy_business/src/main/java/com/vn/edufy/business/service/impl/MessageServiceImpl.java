package com.vn.edufy.business.service.impl;

import com.vn.common_core.exception.BusinessException;
import com.vn.edufy.business.domain.*;
import com.vn.edufy.business.dto.message.*;
import com.vn.edufy.business.dto.user.UserDTO;
import com.vn.edufy.business.mapper.UserMapper;
import com.vn.edufy.business.repository.AttachmentRepository;
import com.vn.edufy.business.repository.MessageKafkaProducerRepository;
import com.vn.edufy.business.repository.MessageRepository;
import com.vn.edufy.business.repository.ProfanityRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.business.service.MessageService;
import com.vn.edufy.common.enums.attachment.EntityType;
import com.vn.edufy.common.enums.role.Role;
import com.vn.edufy.common.util.UserUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.security.Principal;
import java.util.*;
import java.util.stream.Collectors;
import java.util.regex.Pattern;

@Service
@Slf4j
@RequiredArgsConstructor
public class MessageServiceImpl implements MessageService {

    private final UserRepository<Student> studentRepository;
    private final UserRepository<Tutor> tutorRepository;
    private final MessageKafkaProducerRepository messageKafkaProducerRepository;
    private final MessageRepository messageRepository;
    private final AttachmentRepository attachmentRepository;
    private final UserMapper userMapper;
    private final ProfanityRepository profanityRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Override
    public void sendPrivateMessage(MessageDTO messageDTO, Principal principal) {
        String senderUsername = principal.getName();
        messageDTO.setFrom(senderUsername);
        String receiverUsername = messageDTO.getTo();
        validateMessageContent(messageDTO.getText());
        UserDTO sender = findUserByUsername(senderUsername);
        UserDTO receiver = findUserByUsername(receiverUsername);
        List<Attachment> attachments = Optional.ofNullable(messageDTO.getAttachments())
                .orElse(List.of())
                .stream()
                .filter(StringUtils::hasText)
                .map(url -> Attachment.builder()
                        .url(url)
                        .entityType(EntityType.MESSAGE)
                        .build())
                .collect(Collectors.toList());
        Message message = Message.builder()
                .senderId(sender.getId())
                .receiverId(receiver.getId())
                .message(messageDTO.getText())
                .attachments(attachments)
                .build();
        Message savedMessage = messageRepository.saveMessage(message);
        if (!attachments.isEmpty()) {
            attachments.stream()
                    .filter(att -> StringUtils.hasText(att.getUrl()))
                    .forEach(att -> {
                        att.setEntityId(savedMessage.getId());
                        if (att.getEntityType() == null) {
                            att.setEntityType(EntityType.MESSAGE);
                        }
                    });

            attachmentRepository.saveAll(attachments);
        }
        MessageDTO result = MessageDTO.builder()
                .id(savedMessage.getId())
                .from(senderUsername)
                .to(receiverUsername)
                .createdAt(savedMessage.getCreatedDate())
                .text(messageDTO.getText())
                .attachments(attachments.stream().map(Attachment::getUrl).collect(Collectors.toList()))
                .isDeleted(savedMessage.getIsDeleted())
                .build();
        messageKafkaProducerRepository.sendMessage(result);
    }

    @Override
    public void editMessage(String id, EditMessageDTO editMessageDTO) {
        var username = UserUtil.getCurrentUsername();
        Role role = UserUtil.getCurrentUserRole();
        var user = findUserByUsername(username);
        String receiverUsername = "";
        var message = messageRepository.findMessageByIdAndSenderId(id, user.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Message contains prohibited language",
                        HttpStatus.BAD_REQUEST));
        if(Role.STUDENT.equals(role)) {
            receiverUsername = tutorRepository.getUserById(message.getReceiverId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Tutor not found for student",
                            HttpStatus.NOT_FOUND
                    )).getUsername();
        }
        if(Role.TUTOR.equals(role)) {
            receiverUsername = studentRepository.getUserById(message.getReceiverId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Tutor not found for student",
                            HttpStatus.NOT_FOUND
                    )).getUsername();
        }
        message.setMessage(editMessageDTO.getMessage());
        messageRepository.saveMessage(message);
        MessageDTO result = MessageDTO.builder()
                .id(message.getId())
                .from(username)
                .to(receiverUsername)
                .createdAt(message.getCreatedDate())
                .text(message.getMessage())
                .isDeleted(false)
                .build();
        messagingTemplate.convertAndSendToUser(receiverUsername,"/queue/messages", result);
    }

    @Override
    @Transactional
    public void restoreMessage(String id) {
        var username = UserUtil.getCurrentUsername();
        Role role = UserUtil.getCurrentUserRole();
        var user = findUserByUsername(username);
        var message = messageRepository.findMessageByIdAndSenderId(id, user.getId())
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Message contains prohibited language",
                        HttpStatus.BAD_REQUEST));
        List<Attachment> attachments = attachmentRepository.findByEntityIdAndType(message.getId(), EntityType.MESSAGE);
        Set<String> attachmentIds = attachments.stream().map(Attachment::getId).collect(Collectors.toSet());
        if(!attachments.isEmpty()) {
            attachmentRepository.deleteByIds(attachmentIds);
        }
        messageRepository.restoreMessage(message.getId());
        String receiverUsername = "";
        if(Role.STUDENT.equals(role)) {
            receiverUsername = tutorRepository.getUserById(message.getReceiverId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Tutor not found for student",
                            HttpStatus.NOT_FOUND
                    )).getUsername();
        }
        if(Role.TUTOR.equals(role)) {
            receiverUsername = studentRepository.getUserById(message.getReceiverId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND.value(),
                            "Tutor not found for student",
                            HttpStatus.NOT_FOUND
                    )).getUsername();
        }
        MessageDTO result = MessageDTO.builder()
                .id(message.getId())
                .from(username)
                .to(receiverUsername)
                .createdAt(message.getCreatedDate())
                .text(message.getMessage())
                .attachments(attachments.stream().map(Attachment::getUrl).collect(Collectors.toList()))
                .isDeleted(true)
                .build();
        messagingTemplate.convertAndSendToUser(receiverUsername,"/queue/messages", result);
    }

    @Override
    public void saveMessage(Message message) {
        Message savedMessage = messageRepository.saveMessage(message);
        List<Attachment> attachments = Optional.ofNullable(message.getAttachments())
                .orElse(List.of());
        if (attachments.isEmpty()) {
            return;
        }
        List<Attachment> attachmentsToSave = attachments.stream()
                .filter(attachment -> StringUtils.hasText(attachment.getUrl()))
                .peek(attachment -> {
                    attachment.setEntityId(savedMessage.getId());
                    if (attachment.getEntityType() == null) {
                        attachment.setEntityType(EntityType.MESSAGE);
                    }
                })
                .collect(Collectors.toList());

        if (!attachmentsToSave.isEmpty()) {
            attachmentRepository.saveAll(attachmentsToSave);
        }
    }

    private void validateMessageContent(String messageText) {
        if (!StringUtils.hasText(messageText)) {
            return;
        }
        var profanities = profanityRepository.getProfanities();
        if (profanities.isEmpty()) {
            return;
        }
        String normalized = messageText.toLowerCase(Locale.ROOT);
        for (String profanity : profanities) {
            if (!StringUtils.hasText(profanity)) {
                continue;
            }
            if (profanity.contains(" ")) {
                if (normalized.contains(profanity)) {
                    throw new BusinessException(
                            HttpStatus.BAD_REQUEST.value(),
                            "Message contains prohibited language",
                            HttpStatus.BAD_REQUEST);
                }
            } else if (containsWord(normalized, profanity)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST.value(),
                        "Message contains prohibited language",
                        HttpStatus.BAD_REQUEST);
            }
        }
    }

    private boolean containsWord(String text, String word) {
        String pattern = "(?<![\\p{Alnum}_])" + Pattern.quote(word) + "(?![\\p{Alnum}_])";
        return Pattern.compile(pattern, Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE)
                .matcher(text)
                .find();
    }

    @Override
    public Page<MessageHistoryDTO> findMessageHistory(MessageSearchDTO messageSearchDTO) {
        var pageable = messageSearchDTO.toPageable();
        UserDTO sender = findUserByUsername(messageSearchDTO.getSenderUsername());
        UserDTO receiver = findUserByUsername(messageSearchDTO.getReceiverUsername());
        Page<Message> messages = messageRepository.findMessageHistory(sender.getId(), receiver.getId(), pageable);
        Set<String> messageIds = messages.getContent()
                .stream()
                .map(Message::getId)
                .collect(Collectors.toSet());
        List<Attachment> attachments = attachmentRepository.findByEntityIds(messageIds);
        Map<String, List<String>> attachmentMap = attachments.stream()
                .collect(Collectors.groupingBy(
                        Attachment::getEntityId,
                        Collectors.mapping(Attachment::getUrl, Collectors.toList())
                ));
        return messages.map(message -> {
            boolean fromSender = message.getSenderId().equals(sender.getId());
            return MessageHistoryDTO.builder()
                    .id(message.getId())
                    .senderUsername(fromSender ? sender.getUsername() : receiver.getUsername())
                    .receiverUsername(fromSender ? receiver.getUsername() : sender.getUsername())
                    .message(message.getMessage())
                    .createdAt(message.getCreatedDate())
                    .isDeleted(message.getIsDeleted())
                    .attachments(attachmentMap.getOrDefault(message.getId(), List.of()))
                    .build();
        });
    }


    @Override
    public Page<MessageConversationDTO> findConversations(MessageConversationSearchDTO messageConversationSearchDTO) {
        var pageable = messageConversationSearchDTO.toPageable();
        UserDTO currentUser = findUserByUsername(messageConversationSearchDTO.getUsername());
        String currentUserId = currentUser.getId();
        Page<Message> latestMessages = messageRepository.findLatestConversations(currentUserId, pageable);
        Set<String> messageIds = latestMessages.getContent()
                .stream()
                .map(Message::getId)
                .collect(Collectors.toSet());
        return latestMessages.map(message -> {
            String counterpartId = message.getSenderId().equals(currentUserId)
                    ? message.getReceiverId()
                    : message.getSenderId();
            UserDTO counterpart = findUserById(counterpartId);
            List<Attachment> attachments = attachmentRepository.findByEntityIds(messageIds);
            Map<String, List<String>> attachmentMap = attachments.stream()
                    .collect(Collectors.groupingBy(
                            Attachment::getEntityId,
                            Collectors.mapping(Attachment::getUrl, Collectors.toList())
                    ));
            return MessageConversationDTO.builder()
                    .counterpartUsername(counterpart.getUsername())
                    .firstName(counterpart.getFirstName())
                    .lastName(counterpart.getLastName())
                    .avatar(counterpart.getAvatar())
                    .message(message.getMessage())
                    .createdAt(message.getCreatedDate())
                    .attachments(attachmentMap.get(message.getId()))
                    .type(EntityType.MESSAGE.toString())
                    .build();
        });
    }



    private UserDTO findUserByUsername(String username) {
        Student student = studentRepository.getUserByUsername(username);
        if (student != null) {
            return userMapper.fromStudent(student);
        }
        Tutor tutor = tutorRepository.getUserByUsername(username);
        if (tutor != null) {
            return userMapper.fromTutor(tutor);
        }
        throw new BusinessException(HttpStatus.NOT_FOUND.value(), "User not found: " + username,
                HttpStatus.NOT_FOUND);
    }

    private UserDTO findUserById(String id) {
        Optional<Student> student = studentRepository.getUserById(id);
        if (student.isPresent()) {
            return userMapper.fromStudent(student.get());
        }
        Optional<Tutor> tutor = tutorRepository.getUserById(id);
        if (tutor.isPresent()) {
            return userMapper.fromTutor(tutor.get());
        }
        throw new BusinessException(HttpStatus.NOT_FOUND.value(), "User not found: " + id,
                HttpStatus.NOT_FOUND);
    }
}
