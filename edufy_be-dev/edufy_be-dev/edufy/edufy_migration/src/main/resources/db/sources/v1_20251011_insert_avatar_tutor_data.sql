UPDATE tutors
SET avatar = CONCAT(
        'https://api.dicebear.com/9.x/adventurer-neutral/svg?seed=',
        username
             )
WHERE avatar IS NULL;
