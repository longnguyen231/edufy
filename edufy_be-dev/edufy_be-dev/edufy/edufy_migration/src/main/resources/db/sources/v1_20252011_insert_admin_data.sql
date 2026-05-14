INSERT INTO `admins` (
    `id`,
    `username`,
    `email`,
    `first_name`,
    `last_name`,
    `avatar`,
    `phone_number`,
    `date_of_birth`,
    `address`,
    `gender`,
    `created_date`,
    `created_by`,
    `last_modified_date`,
    `last_modified_by`,
    `account_id`,
    `role`
) VALUES
    (
        '14391240-3ce1-4e48-8479-0e0e0b005025',
        'admin',
        'admin@edufy.local',
        'System',
        'Admin',
        NULL,
        '0367662862',
        NULL,
        'Ho Chi Minh City',
        NULL,
        NOW(),
        'system',
        NOW(),
        'system',
        'ec92fcd3-ed5d-460e-9148-7263bb8692ee',
     'ADMIN'
    );

INSERT INTO contract_template (id, title, content, admin_id, created_by, create_date, last_modified_date, last_modified_by, is_delete) VALUES ('12a82f9c-5682-4a3e-95c5-b2bd5681e561', 'Hợp đồng dịch vụ gia sư', '<p><strong>HỢP ĐỒNG&nbsp;L&Agrave;M GIA SƯ</strong></p>
<p><em>Số: &hellip;&hellip;&hellip;&hellip;&hellip;../HĐGS</em></p>
<p><strong><em>&nbsp;</em></strong></p>
<p><em>H&ocirc;m nay, ng&agrave;y... th&aacute;ng... năm... tại (địa điểm)&nbsp;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;..... ch&uacute;ng t&ocirc;i gồm c&oacute;:</em></p>
<p><strong>B&ecirc;n A</strong>: (B&ecirc;n thu&ecirc; dịch vụ)</p>
<p>Họ v&agrave; t&ecirc;n:.........................................................................................................................................</p>
<p>Sinh năm:.........................................................................................................................................</p>
<p>Địa chỉ thường tr&uacute;:............................................................................................................................</p>
<p>Điện thoại:.........................................................................................................................................</p>
<p>&nbsp;</p>
<p><strong>B&ecirc;n B</strong>: (B&ecirc;n thực hiện dịch vụ)</p>
<p>Họ v&agrave; t&ecirc;n:..........................................................................................................................................</p>
<p>Sinh năm:..........................................................................................................................................</p>
<p>Địa chỉ li&ecirc;n lạc:..................................................................................................................................</p>
<p>Điện thoại:.........................................................................................................................................</p>
<p>&nbsp;</p>
<p><em>Sau khi trao đổi v&agrave; b&agrave;n bạc hai b&ecirc;n đi đến thống nhất lập hợp đồng dịch vụ với nội dung v&agrave; điều khoản sau:</em></p>
<p>&nbsp;</p>
<p><strong>Điều 1: Đối tượng hợp đồng</strong></p>
<p>B&ecirc;n A đồng &yacute; để b&ecirc;n B (L&agrave;:...........................) l&agrave;m gia sư dạy k&egrave;m c&aacute;c m&ocirc;n:....... lớp:...... cho ch&aacute;u (n&ecirc;u họ, t&ecirc;n, tuổi từng ch&aacute;u) với y&ecirc;u cầu sau:</p>
<p>- Địa điểm học: tại tư gia của b&ecirc;n A tại số nh&agrave;:..... đường (n&ecirc;u địa danh)</p>
<p>- Thời gian học theo lịch sau: v&agrave;o c&aacute;c ng&agrave;y:......... kể từ ng&agrave;y... th&aacute;ng... năm... đến ng&agrave;y... th&aacute;ng... năm...</p>
<p>- Về gi&aacute;o tr&igrave;nh: B&ecirc;n B bi&ecirc;n soạn tr&ecirc;n cơ sở gi&aacute;o tr&igrave;nh............ v&agrave; được b&ecirc;n A th&ocirc;ng qua</p>
<p>&nbsp;</p>
<p><strong>Điều 2: Th&ugrave; lao v&agrave; phương thức thanh to&aacute;n</strong></p>
<p>- B&ecirc;n A đồng &yacute; trả cho b&ecirc;n B một giờ giảng cho một ch&aacute;u l&agrave;....... đồng</p>
<p>- Số tiền n&agrave;y sẽ được thanh to&aacute;n h&agrave;ng tuần v&agrave;o cuối giờ giảng của ng&agrave;y thứ bảy.</p>
<p>- Đồng tiền thanh to&aacute;n l&agrave; đồng Việt Nam</p>
<p>- H&igrave;nh thức thanh to&aacute;n: Bằng tiền mặt</p>
<p>&nbsp;</p>
<p><strong>Điều 3: Nghĩa vụ của b&ecirc;n A</strong></p>
<p>- Đ&ocirc;n đốc, nhắc nhở con em m&igrave;nh học đ&uacute;ng giờ</p>
<p>- Bảo đảm địa điểm, thời gian, dụng cụ giảng dạy v&agrave; phương tiện gi&uacute;p cho học sinh đạt kết quả (bảng, phấn hoặc b&uacute;t viết v&agrave; &aacute;nh s&aacute;ng).</p>
<p>- Thanh to&aacute;n tiền th&ugrave; lao cho b&ecirc;n B đầy đủ v&agrave; đ&uacute;ng hạn</p>
<p>&nbsp;</p>
<p><strong>Điều 4: Nghĩa vụ của b&ecirc;n B</strong></p>
<p>- Bảo đảm giờ học cho hai ch&aacute;u đ&uacute;ng lịch (nếu v&igrave; một l&yacute; do n&agrave;o đ&oacute; m&agrave; phải nghỉ dạy phải điện thoại b&aacute;o trước cho b&ecirc;n A &iacute;t nhất l&agrave; 3 giờ v&agrave; phải dạy b&ugrave; v&agrave;o một ng&agrave;y kh&aacute;c do hai b&ecirc;n thỏa thuận ngay sau đ&oacute;, nhưng số buổi nghỉ kh&ocirc;ng được qu&aacute; 3 buổi/th&aacute;ng.</p>
<p>- C&oacute; gi&aacute;o tr&igrave;nh, gi&aacute;o &aacute;n theo đ&uacute;ng y&ecirc;u cầu</p>
<p>- Bảo đảm hết kh&oacute;a học tr&igrave;nh độ của c&aacute;c ch&aacute;u phải đạt được......</p>
<p>- Giữ g&igrave;n b&iacute; mật về những th&ocirc;ng tin của gia cảnh trong suốt thời gian giảng dạy cũng như sau n&agrave;y (hoặc n&oacute;i c&aacute;ch kh&aacute;c l&agrave; kh&ocirc;ng l&agrave;m phương hại đến gia đ&igrave;nh của b&ecirc;n A) m&agrave; trong thời gian giảng dạy tại gia đ&igrave;nh.</p>
<p>- Kh&ocirc;ng được chuyển giao nghĩa vụ cho người thứ ba nếu chưa được b&ecirc;n A chấp nhận.</p>
<p>&nbsp;</p>
<p><strong>Điều 5: Những thỏa thuận kh&aacute;c</strong></p>
<p>- Sau thời gian học tập l&agrave; một th&aacute;ng nếu x&eacute;t thấy tr&igrave;nh độ cũng như học lực của c&aacute;c ch&aacute;u hoặc ch&aacute;u.... kh&ocirc;ng đạt được hiệu quả như mong muốn th&igrave; b&ecirc;n B c&oacute; quyền ngưng hợp đồng trước thời hạn.</p>
<p>- Hai b&ecirc;n cam kết thực hiện đầy đủ c&aacute;c điều khoản ghi trong hợp đồng, nếu c&oacute; vấn đề bất lợi g&igrave; ph&aacute;t sinh, c&aacute;c b&ecirc;n phải chủ động trao đổi, b&agrave;n bạc gi&uacute;p đỡ lẫn nhau tr&ecirc;n cơ sở b&igrave;nh đẳng, t&ocirc;n trọng v&agrave; hiểu biết lẫn nhau.</p>
<p>&nbsp;</p>
<p><strong>Điều 6: Thời gian c&oacute; hiệu lực của hợp đồng</strong></p>
<p>Hợp đồng c&oacute; hiệu lực kể từ ng&agrave;y... th&aacute;ng... năm... đến ng&agrave;y... th&aacute;ng... năm... v&agrave; được lập th&agrave;nh hai bản, mỗi b&ecirc;n giữ một bản để theo d&otilde;i thực hiện.</p>
<p>&nbsp;</p>
<p><strong>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;ĐẠI DIỆN B&Ecirc;N A&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;ĐẠI DIỆN B&Ecirc;N B</strong></p>
<p><em>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(K&yacute; t&ecirc;n)&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(K&yacute; t&ecirc;n)</em></p>
<p>&nbsp;</p>
<div id="mttContainer" class="bootstrapiso notranslate" style="transform: translate(994px, 4px);" title="" data-original-title="">&nbsp;</div>
<div id="tudienjp">
<div class="o-search-mobile" style="top: 0px; left: 0px; display: none;"><img style="width: 27px; height: 27px;" src="data:image/png;base64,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" alt="Từ điển JP" width="27" height="27" /></div>
<div class="o-popup-tag o-bg-white o-border o-rounded o-shadow" style="width: 400px; top: 0px; left: 0px; display: none;">
<div><button class="btn-sm o-btn-close o-position-absolute o-top-0 o-end-0 o-mt-1 o-me-1" type="button"></button>
<ul class="o-nav o-nav-tabs o-pop-nav">
<li class="o-nav-item">
<div class="o-nav-link o-active" data-bs-toggle="tab">Từ vựng</div>
</li>
<li class="o-nav-item">
<div class="o-nav-link" data-bs-toggle="tab">H&aacute;n tự</div>
</li>
<li class="o-nav-item">
<div class="o-nav-link" data-bs-toggle="tab">Dịch</div>
</li>
</ul>
<div class="o-selected-result o-pt-1">
<div>Đang t&igrave;m kiếm ...</div>
<div class="o-fs-6 o-mt-2" style="line-height: 1.7;">
<div class="o-float-start">
<div class="o-form-check"><input id="flexCheckTudienjpLang" class="o-form-check-input" type="checkbox" /><label for="flexCheckTudienjpLang"> Tiếng Anh </label></div>
</div>
<div class="o-float-end o-me-1"><a class="o-link-secondary o-text-decoration-none" href="https://tudienjp.com/setting/" target="_blank">C&agrave;i đặt</a></div>
</div>
</div>
</div>
</div>
</div>
<div id="tudienjpSetting">&nbsp;</div>
<div id="tudienjpOff">&nbsp;</div>', '14391240-3ce1-4e48-8479-0e0e0b005025', 'system', '2025-10-18 15:50:26', '2025-10-18 15:50:31', 'system', 0);
