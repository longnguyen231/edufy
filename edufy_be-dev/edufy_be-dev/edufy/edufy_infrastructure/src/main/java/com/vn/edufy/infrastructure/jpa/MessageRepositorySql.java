package com.vn.edufy.infrastructure.jpa;

import com.vn.edufy.infrastructure.entity.MessageSql;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface MessageRepositorySql extends JpaRepository<MessageSql, String> {
    @Query("""
    SELECT m FROM MessageSql m
    WHERE (
        (m.senderId = :senderId AND m.receiverId = :receiverId)
        OR
        (m.senderId = :receiverId AND m.receiverId = :senderId)
    )
""")
    Page<MessageSql> findChatHistory(
            @Param("senderId") String senderId,
            @Param("receiverId") String receiverId,
            Pageable pageable
    );


    @Modifying
    @Query("UPDATE MessageSql m SET m.isDeleted = true WHERE m.id = :id")
    void restoreMessage(@Param("id") String id);

    @Query("SELECT m FROM MessageSql m WHERE m.id = :id AND m.senderId = :senderId AND m.isDeleted = false ")
    Optional<MessageSql> findMessageByIdAndSenderId(@Param("id") String id, @Param("senderId") String senderId);

    @Query(value = """
            SELECT m.*
            FROM messages m
            WHERE m.is_deleted = false
              AND (m.sender_id = :userId OR m.receiver_id = :userId)
              AND NOT EXISTS (
                    SELECT 1
                    FROM messages other
                    WHERE other.is_deleted = false
                      AND ((other.sender_id = m.sender_id AND other.receiver_id = m.receiver_id)
                          OR (other.sender_id = m.receiver_id AND other.receiver_id = m.sender_id))
                      AND (other.created_date > m.created_date
                          OR (other.created_date = m.created_date AND other.id > m.id))
                )
            ORDER BY m.created_date DESC, m.id DESC
            """,
            countQuery = """
                SELECT COUNT(*)
                FROM (
                         SELECT CASE
                                    WHEN m.sender_id = :userId THEN m.receiver_id
                                    ELSE m.sender_id
                                END AS partner_id
                         FROM messages m
                         WHERE m.is_deleted = false
                           AND (m.sender_id = :userId OR m.receiver_id = :userId)
                         GROUP BY partner_id
                     ) latest
            """,
            nativeQuery = true)
    Page<MessageSql> findLatestConversations(@Param("userId") String userId, Pageable pageable);
}
