# COS-BOD-05 · Hệ thống Dữ liệu Điều hành (8 Module & 12 Bảng chuẩn)

## Điều 1 · Kiến trúc 8 Module BOD-BASE (52 bảng: 16 DIM · 23 FACT · 13 LOG)
1. `BOD-BASE-01 · Chiến lược & OKR`: `FACT_01_02_OKR công ty & phòng ban`, Dashboard OKR + Form check-in KR.
2. `BOD-BASE-02 · Họp điều hành & Action Log`: `FACT_01_Kỳ họp (REV-YYYYMM)`, `LOG_DECISIONS`, Dashboard action.
3. `BOD-BASE-03 · Danh mục dự án & Nguồn lực`: `FACT_01_Portfolio dự án (RAG)`, Dashboard portfolio.
4. `BOD-BASE-04 · Rủi ro & Cảnh báo điều hành`: `FACT_01_Sổ rủi ro công ty (RSK)`, Dashboard cảnh báo đỏ.
5. `BOD-BASE-05 · Phê duyệt ngoại lệ & Thẩm quyền`: `FACT_01_Đề nghị ngoại lệ (EXC-YYMM-###)`, Dashboard ngoại lệ.
6. `BOD-BASE-06 · Hiệu quả tài chính & Dòng tiền`: `FACT_01_P&L theo dự án`, Dashboard tài chính + Form duyệt chi lớn.
7. `BOD-BASE-07 · Nhân sự chủ chốt & Văn hóa`: `FACT_01_Kế hoạch kế thừa`, Form cảnh báo sớm nghỉ việc.
8. `BOD-BASE-08 · Cải tiến hệ thống COS`: `FACT_02_Đề xuất cải tiến`, Dashboard SOP.

## Điều 2 · 12 Bảng chuẩn Data Model (DIM / FACT / LOG)
- `DIM_KPI`: `KPI_ID, NAME, FORMULA, OWNER_DEPT, DATA_SOURCE, THRESHOLD`
- `DIM_MEETING`: `MEET_ID, NAME, FREQUENCY, OWNER, TEMPLATE_LINK`
- `DIM_POLICY`: `POLICY_ID, VERSION, EFFECTIVE_DATE, OWNER`
- `FACT_KPI_WEEKLY`: `WEEK, KPI_ID, VALUE, STATUS (R/Y/G)`
- `FACT_OBJECTIVES`: `OBJ_ID, PERIOD, OWNER, TARGET, STATUS`
- `FACT_INITIATIVES`: `PRJ_ID, OBJ_ID, OWNER, DUE_DATE, STATUS`
- `FACT_BUDGET`: `PLAN, ACTUAL, VARIANCE`
- `FACT_RISK_REGISTER`: `IMPACT, LIKELIHOOD, OWNER, MITIGATION` (mã `RSK-YYMM-###`)
- `FACT_ISSUES`: `SOURCE, PRIORITY, OWNER, DUE_DATE`
- `LOG_DECISIONS`: `DATE, MEETING_ID, DECISION, OWNER, DUE_DATE` (mã `BOD-DEC-YYYYMM-##`)
- `LOG_ACTIONS`: `DECISION_ID, OWNER, DUE_DATE, STATUS` (mã `ACT-YYMM-###`)
- `LOG_APPROVALS`: `OBJ_TYPE, STEP, APPROVER, RESULT, TIME` (mã `EXC-YYMM-###`)

## Điều 3 · Nguyên tắc đồng bộ & Phân quyền Need-to-Know
- Không ghi chéo giữa các Base: bảng gốc nằm ở phòng ban, tầng BGĐ chỉ đồng bộ 1 chiều qua `DIM_00`.
- Các phân hệ nhạy cảm (`BOD-BASE-05` Ngoại lệ, `BOD-BASE-06` Tài chính P&L, `BOD-BASE-07` Nhân sự chủ chốt & Lương) bật quyền Need-to-Know, chỉ Ban Giám đốc và người có thẩm quyền được xem.
