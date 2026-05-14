package com.vn.edufy.infrastructure.repository;

import com.vn.edufy.business.domain.Student;
import com.vn.edufy.business.repository.StudentRepository;
import com.vn.edufy.business.repository.UserRepository;
import com.vn.edufy.infrastructure.jpa.StudentRepositorySql;
import com.vn.edufy.infrastructure.mapper.StudentSqlMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
@RequiredArgsConstructor
@Slf4j
public class StudentRepositoryImpl implements UserRepository<Student>, StudentRepository {

    private final StudentSqlMapper studentSqlMapper;
    private final StudentRepositorySql studentRepositorySql;

    @Override
    public Student save(Student student) {
        var studentSql =  studentRepositorySql.save(studentSqlMapper.to(student));
        return studentSqlMapper.from(studentSql);
    }

    @Override
    public Student getUserByUsername(String username) {
        return studentSqlMapper.from(studentRepositorySql.findStudentByUserName(username));
    }

    @Override
    public Optional<Student> getUserById(String id) {
        return studentRepositorySql.findStudentById(id).map(studentSqlMapper::from);
    }

    @Override
    public boolean isUserExist(String accountId) {
        return studentRepositorySql.isStudentExist(accountId);
    }

    @Override
    public Student getUserByAccountId(String accountId) {
        return studentSqlMapper.from(studentRepositorySql.findStudentByAccountId(accountId));
    }

    @Override
    public List<Student> getStudentByIds(Set<String> studentIds) {
        return studentRepositorySql.findStudentByIds(studentIds)
                .stream().map(studentSqlMapper::from).toList();
    }

    @Override
    public List<Student> getUsersByIds(Collection<String> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return studentRepositorySql.findStudentByIds(Set.copyOf(ids))
                .stream().map(studentSqlMapper::from).toList();
    }

    @Override
    public Optional<Student> getUserByPhone(String phone) {
        return studentRepositorySql.findStudentByPhone(phone).map(studentSqlMapper::from);
    }

    @Override
    public Optional<Student> getVerifiedUserById(String id) {
        return studentRepositorySql.findVerifiedStudentById(id).map(studentSqlMapper::from);
    }
}
