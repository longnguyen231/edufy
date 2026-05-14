# Hướng dẫn triển khai hạ tầng AWS Personalize

Tài liệu này mô tả quy trình tối thiểu để dựng hạ tầng phục vụ pipeline Personalize của Edufy khi **chưa có đội DevOps**. Mục tiêu: có thể lặp lại, an toàn, và dễ quản lý.

## 1. Chuẩn bị
- AWS CLI v2 đã đăng nhập và set region (ví dụ `ap-southeast-2`).
- Quyền IAM đủ để tạo S3, IAM Role, Personalize (nên dùng tài khoản quản trị, bật MFA).
- Bộ dữ liệu lịch sử interactions (CSV/JSON) đã export đúng schema.
- Thư mục dự án này chứa file CloudFormation `infra/personalize/personalize-stack.yaml`.

### Đăng nhập vào AWS CLI profile bằng ``aws configure --profile <your-profile>``
### BẮT BUỘC : Thêm ``--profile <your-profile>`` vào các lệnh AWS CLI.
### CÁCH ĐỂ LẤY LẠI STACKNAME KHI MUỐN UPDATE CHO STACK : 
```powershell
aws cloudformation describe-stacks `
    --query 'Stacks | sort_by(@, &CreationTime)[-1].StackName' `
    --output text `
	--profile edufy
```

## 2. Các giá trị đầu vào
| Tham số | Gợi ý |
|--------|-------|
| `ProjectName` | `edufy` |
| `Environment` | `dev`, `staging`, `prod` |
| `RawDataBucketName` | Tên bucket chứa dữ liệu thô, nên theo chuẩn `<project>-<env>-personalize-raw` |
| `InitialInteractionsS3Uri` | `s3://<bucket>/imports/interactions.csv` (để trống nếu chưa có dữ liệu) |
| `PersonalizeRecipeArn` | ARN recipe mặc định: `arn:aws:personalize:::recipe/aws-user-personalization` (để trống nếu chưa cần solution) |

## 3. Triển khai CloudFormation
```powershell
$stackName = "edufy-personalize-dev"
aws cloudformation deploy `
  --template-file infra/personalize/personalize-stack.yaml `
  --stack-name $stackName `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides `
    ProjectName=edufy `
    Environment=dev `
    RawDataBucketName=edufy-bucket-sep490 `
    UserPersonalizationRecipeArn="" `
    PersonalizedRankingRecipeArn="" `
  --profile <AWS_PROFILE>
```

> Nếu chưa có dữ liệu đầu tiên hoặc chưa muốn tạo solution, loại bỏ 2 tham số tương ứng hoặc để giá trị rỗng.

Sau khi stack hoàn thành hoặc được cập nhật (ví dụ khi bổ sung quyền truy cập S3), lấy các output:
```powershell
aws cloudformation describe-stacks `
  --stack-name $stackName `
  --query "Stacks[0].Outputs[].[OutputKey,OutputValue]" `
  --output table `
  --profile <AWS_PROFILE>
```

Các ARN trả về cần được ghi lại và cấu hình vào `application.yml` hoặc Parameter Store.

### Tạo Event Tracker và Tracking ID
CloudFormation hiện chưa hỗ trợ `AWS::Personalize::EventTracker`, nên tạo thủ công:

```powershell
$datasetGroupArn = "<DATASET_GROUP_ARN>"
$trackerName = "edufy-dev-event-tracker"
$eventTrackerArn = aws personalize create-event-tracker `
  --name $trackerName `
  --dataset-group-arn $datasetGroupArn `
  --query "eventTrackerArn" `
  --output text `
  --profile <AWS_PROFILE>

$trackingId = aws personalize describe-event-tracker `
  --event-tracker-arn $eventTrackerArn `
  --query "eventTracker.trackingId" `
  --output text `
  --profile <AWS_PROFILE>
```

Lưu cả `eventTrackerArn` và `trackingId` để cấu hình cho ứng dụng. (dùng echo $trackingId để in ra).

## 4. Tải dữ liệu lịch sử lên S3
```powershell
aws s3 cp .\interactions.csv s3://edufy-bucket-sep490/imports/interactions.csv `
  --profile <AWS_PROFILE>
```

## 5. Chạy import bổ sung (khi có dữ liệu mới)
```powershell
$timestamp = Get-Date -Format 'yyyyMMddHHmm'
aws personalize create-dataset-import-job `
  --job-name "edufy-dev-interactions-$timestamp" `
  --dataset-arn arn:aws:personalize:ap-southeast-1:625246225529:dataset/edufy-dev-dataset-group/INTERACTIONS `
  --data-source dataLocation=s3://edufy-bucket-sep490/imports/ `
  --role-arn arn:aws:iam::625246225529:role/edufy-dev-personalize-role `
  --profile edufy
```

Theo dõi trạng thái:
```powershell
aws personalize describe-dataset-import-job `
  --dataset-import-job-arn <DATASET_IMPORT_JOB_ARN> `
  --query "datasetImportJob.status" `
  --profile <AWS_PROFILE>
```

## 5.5. Chạy import bổ sung (khi có dữ liệu mới)
```powershell
aws cloudformation deploy `
  --template-file infra/personalize/personalize-stack.yaml `
  --stack-name $stackName `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides `
    ProjectName=edufy `
    Environment=dev `
  --profile <AWS_PROFILE>
```

## 6. Huấn luyện solution và tạo campaign (tùy chọn)
Sau khi có dữ liệu tương tác:
```powershell
$solutionArn = "<SOLUTION_ARN>"
aws personalize create-solution-version `
  --solution-arn $solutionArn `
  --profile <AWS_PROFILE>

$solutionVersionArn = "<NEW_SOLUTION_VERSION_ARN>"
aws personalize create-campaign `
  --name edufy-dev-campaign `
  --solution-version-arn $solutionVersionArn `
  --profile <AWS_PROFILE>
```

Sau khi campaign hoạt động, ghi `CampaignArn` vào config ứng dụng để dùng `GetRecommendations`.

## 7. Phân quyền cho ứng dụng runtime
- Tạo IAM user/role riêng cho service backend chỉ có quyền:
  - `personalize:PutEvents`
  - `personalize:GetRecommendations`
  - `s3:GetObject` (với prefix kết quả nếu cần)
- Không cấp quyền tạo/xóa Personalize hay S3.
- Inject access key/role vào ứng dụng thông qua secret manager hoặc biến môi trường.

## 8. Cập nhật cấu hình ứng dụng
Trong `application.yml` (hoặc `.env`):
```yaml
aws:
  personalize:
    dataset-group-arn: <DATASET_GROUP_ARN>
    solution-arn: <SOLUTION_ARN_TÙY_CHỌN>
    tracking-id: <TRACKING_ID>
```

## 8.5 Tạo filter 

> Gợi ý: sao chép file `edufy/edufy_application/src/main/resources/application-local.example.yml`
> thành `application-local.yml` (file này đã được git ignore), rồi điền
> ARN thực. Khi chạy local, thêm `--spring.profiles.active=local` để Spring
> nạp cấu hình này.

Nhớ sync lại các giá trị giữa môi trường dev/staging/prod.

## 9. Quy trình vận hành đề xuất
1. Export tương tác mới → upload vào S3.
2. Chạy `create-dataset-import-job`.
3. Khi đủ dữ liệu hoặc có cập nhật model → `create-solution-version` → `create-campaign` (hoặc `update-campaign`).
4. Ứng dụng runtime chỉ cần `tracking-id` (PutEvents) và `campaignArn` (GetRecommendations).

## 10. Khuyến nghị bổ sung
- Lưu file này cùng repo để bất kỳ thành viên nào cũng có thể lặp lại quy trình.
- Sử dụng `aws cloudformation package` + CodeCommit/CodePipeline nếu sau này muốn tự động hóa.
- Ghi lại lịch sử các ARN/phiên bản trong wiki nội bộ để tiện đối chiếu khi troubleshooting.
- Nếu Personalize báo lỗi không đọc được dữ liệu S3, hãy chạy lại lệnh `aws cloudformation deploy` phía trên để cập nhật bucket policy (template đã thêm quyền cho role và service Personalize truy cập bucket).
