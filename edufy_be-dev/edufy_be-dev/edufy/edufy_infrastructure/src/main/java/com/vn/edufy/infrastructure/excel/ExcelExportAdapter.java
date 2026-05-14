package com.vn.edufy.infrastructure.excel;

import com.vn.edufy.business.port.ExcelExportPort;
import com.vn.edufy.business.port.ExcelExportPort.ColumnType;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import com.vn.edufy.common.constant.DateTimeConstant;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CreationHelper;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class ExcelExportAdapter implements ExcelExportPort {

    private static final DateTimeFormatter DEFAULT_DATE_TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
            .withZone(DateTimeConstant.VIETNAM_ZONE_ID);

    @Override
    public byte[] exportTutorList(ExcelExportRequest request) {
        return buildStreamingWorkbook(request);
    }

    @Override
    public byte[] exportStudentList(ExcelExportRequest request) {
        return buildStreamingWorkbook(request);
    }

    @Override
    public byte[] exportRevenueReport(ExcelExportRequest request) {
        return buildStreamingWorkbook(request);
    }

    private byte[] buildStreamingWorkbook(ExcelExportRequest request) {
        Objects.requireNonNull(request.getColumns(), "columns must not be null");
        var rows = request.getRows() == null ? java.util.List.<java.util.List<?>>of() : request.getRows();
        String sheetName = request.getSheetName();
        if (sheetName == null || sheetName.isBlank()) {
            sheetName = "Sheet1";
        }
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet(sheetName);
            TemplateStyles styles = createStyles(workbook);

            int rowIndex = 0;
            rowIndex = writeTitle(sheet, request, styles, rowIndex);
            rowIndex = writeReportMeta(sheet, request, styles, rowIndex);
            rowIndex = writeHeader(sheet, request, styles, rowIndex);
            writeRows(sheet, request, styles, rowIndex, rows);
            autoSizeColumns(sheet, request.getColumns().size());
            sheet.createFreezePane(0, 3);

            workbook.write(outputStream);
            return outputStream.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Unable to generate Excel file", e);
        }
    }

    private TemplateStyles createStyles(XSSFWorkbook workbook) {
        TemplateStyles templateStyles = new TemplateStyles();
        CreationHelper helper = workbook.getCreationHelper();

        Font titleFont = workbook.createFont();
        titleFont.setFontName("Arial");
        titleFont.setFontHeightInPoints((short) 14);
        titleFont.setBold(true);

        Font headerFont = workbook.createFont();
        headerFont.setFontName("Arial");
        headerFont.setFontHeightInPoints((short) 11);
        headerFont.setBold(true);

        Font bodyFont = workbook.createFont();
        bodyFont.setFontName("Arial");
        bodyFont.setFontHeightInPoints((short) 11);

        CellStyle titleStyle = workbook.createCellStyle();
        titleStyle.setFont(titleFont);
        titleStyle.setAlignment(HorizontalAlignment.CENTER);
        titleStyle.setVerticalAlignment(VerticalAlignment.CENTER);
        templateStyles.setTitle(titleStyle);

        CellStyle headerStyle = workbook.createCellStyle();
        headerStyle.setFont(headerFont);
        headerStyle.setAlignment(HorizontalAlignment.CENTER);
        headerStyle.setVerticalAlignment(VerticalAlignment.CENTER);
        headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        setBorder(headerStyle);
        templateStyles.setHeader(headerStyle);

        CellStyle textStyle = workbook.createCellStyle();
        textStyle.setFont(bodyFont);
        textStyle.setWrapText(false);
        setBorder(textStyle);
        templateStyles.setText(textStyle);

        CellStyle intStyle = workbook.createCellStyle();
        intStyle.cloneStyleFrom(textStyle);
        intStyle.setDataFormat(helper.createDataFormat().getFormat("#,##0"));
        templateStyles.setInteger(intStyle);

        CellStyle numberStyle = workbook.createCellStyle();
        numberStyle.cloneStyleFrom(textStyle);
        numberStyle.setDataFormat(helper.createDataFormat().getFormat("#,##0.00"));
        templateStyles.setNumber(numberStyle);

        CellStyle currencyStyle = workbook.createCellStyle();
        currencyStyle.cloneStyleFrom(textStyle);
        currencyStyle.setDataFormat(helper.createDataFormat().getFormat("_-#,##0.00_-"));
        templateStyles.setCurrency(currencyStyle);

        CellStyle dateStyle = workbook.createCellStyle();
        dateStyle.cloneStyleFrom(textStyle);
        dateStyle.setDataFormat(helper.createDataFormat().getFormat("yyyy-MM-dd"));
        templateStyles.setDate(dateStyle);

        CellStyle dateTimeStyle = workbook.createCellStyle();
        dateTimeStyle.cloneStyleFrom(textStyle);
        dateTimeStyle.setDataFormat(helper.createDataFormat().getFormat("yyyy-MM-dd HH:mm:ss"));
        templateStyles.setDateTime(dateTimeStyle);

        CellStyle footerStyle = workbook.createCellStyle();
        footerStyle.cloneStyleFrom(textStyle);
        templateStyles.setFooter(footerStyle);

        return templateStyles;
    }

    private void setBorder(CellStyle style) {
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }

    private int writeTitle(Sheet sheet, ExcelExportRequest request, TemplateStyles styles, int startRow) {
        Row titleRow = sheet.createRow(startRow);
        Cell cell = titleRow.createCell(0);
        cell.setCellValue(request.getTitle() != null ? request.getTitle() : "Report");
        cell.setCellStyle(styles.getTitle());
        if (request.getColumns().size() > 1) {
            sheet.addMergedRegion(new CellRangeAddress(startRow, startRow, 0, request.getColumns().size() - 1));
        }
        return startRow + 1;
    }

    private int writeReportMeta(Sheet sheet, ExcelExportRequest request, TemplateStyles styles, int startRow) {
        Row metaRow = sheet.createRow(startRow);
        Cell companyCell = metaRow.createCell(0);
        companyCell.setCellValue(request.getCompanyName() != null ? request.getCompanyName() : "");
        companyCell.setCellStyle(styles.getText());
        if (request.getColumns().size() > 1) {
            sheet.addMergedRegion(new CellRangeAddress(startRow, startRow, 0, request.getColumns().size() - 1));
        }

        Row metaRow2 = sheet.createRow(startRow + 1);
        String range = request.getReportPeriod() != null ? request.getReportPeriod() : "";
        String generated = "Generated at " + DEFAULT_DATE_TIME_FMT.format(
                request.getGeneratedAt() != null ? request.getGeneratedAt() : Instant.now());
        String metaText = range.isBlank() ? generated : range + " | " + generated;
        Cell metaCell = metaRow2.createCell(0);
        metaCell.setCellValue(metaText);
        metaCell.setCellStyle(styles.getText());
        if (request.getColumns().size() > 1) {
            sheet.addMergedRegion(new CellRangeAddress(startRow + 1, startRow + 1, 0, request.getColumns().size() - 1));
        }
        return startRow + 2;
    }

    private int writeHeader(Sheet sheet, ExcelExportRequest request, TemplateStyles styles, int startRow) {
        Row header = sheet.createRow(startRow);
        for (int i = 0; i < request.getColumns().size(); i++) {
            Cell cell = header.createCell(i);
            cell.setCellValue(request.getColumns().get(i).getHeader());
            cell.setCellStyle(styles.getHeader());
            sheet.setColumnWidth(i, request.getColumns().get(i).getWidth() * 256);
        }
        return startRow + 1;
    }

    private void writeRows(
            Sheet sheet,
            ExcelExportRequest request,
            TemplateStyles styles,
            int startRow,
            java.util.List<java.util.List<?>> rows
    ) {
        int rowIndex = startRow;
        for (List<?> rowData : rows) {
            Row row = sheet.createRow(rowIndex++);
            for (int i = 0; i < request.getColumns().size(); i++) {
                Cell cell = row.createCell(i);
                Object value = i < rowData.size() ? rowData.get(i) : null;
                ColumnType type = request.getColumns().get(i).getType();
                applyValue(cell, value, type, styles, request.getColumns().get(i).getCurrencySymbol());
            }
        }
        String footerNote = request.getFooterNote();
        if (footerNote != null && !footerNote.isBlank()) {
            Row footer = sheet.createRow(rowIndex);
            Cell footerCell = footer.createCell(0);
            footerCell.setCellValue(footerNote);
            footerCell.setCellStyle(styles.getFooter());
            if (request.getColumns().size() > 1) {
                sheet.addMergedRegion(new CellRangeAddress(rowIndex, rowIndex, 0, request.getColumns().size() - 1));
            }
        }
    }

    private void applyValue(Cell cell, Object value, ColumnType type, TemplateStyles styles, String currencySymbol) {
        if (value == null) {
            cell.setBlank();
            cell.setCellStyle(styles.getText());
            return;
        }
        switch (type) {
            case INTEGER -> {
                cell.setCellStyle(styles.getInteger());
                cell.setCellValue(toNumber(value).longValue());
            }
            case NUMBER -> {
                cell.setCellStyle(styles.getNumber());
                cell.setCellValue(toNumber(value).doubleValue());
            }
            case CURRENCY -> {
                CellStyle currencyStyle = styles.getCurrency();
                if (currencySymbol != null && !currencySymbol.isBlank()) {
                    CellStyle clone = cell.getSheet().getWorkbook().createCellStyle();
                    clone.cloneStyleFrom(currencyStyle);
                    short fmt = cell.getSheet().getWorkbook().getCreationHelper().createDataFormat()
                            .getFormat("\"" + currencySymbol + "\" #,##0.00");
                    clone.setDataFormat(fmt);
                    currencyStyle = clone;
                }
                cell.setCellStyle(currencyStyle);
                cell.setCellValue(toNumber(value).doubleValue());
            }
            case DATE -> {
                cell.setCellStyle(styles.getDate());
                java.util.Date date = convertToDate(value);
                if (date != null) {
                    cell.setCellValue(date);
                } else {
                    cell.setBlank();
                }
            }
            case DATE_TIME -> {
                cell.setCellStyle(styles.getDateTime());
                java.util.Date date = convertToDate(value);
                if (date != null) {
                    cell.setCellValue(date);
                } else {
                    cell.setBlank();
                }
            }
            case TEXT -> {
                cell.setCellStyle(styles.getText());
                cell.setCellValue(value.toString());
            }
            default -> {
                cell.setCellStyle(styles.getText());
                cell.setCellValue(value.toString());
            }
        }
    }

    private Number toNumber(Object value) {
        if (value instanceof Number number) {
            return number;
        }
        try {
            return Double.parseDouble(value.toString());
        } catch (NumberFormatException ex) {
            return 0;
        }
    }

    private java.util.Date convertToDate(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof java.util.Date date) {
            return date;
        }
        if (value instanceof Instant instant) {
            return java.util.Date.from(instant);
        }
        if (value instanceof java.time.LocalDateTime ldt) {
            return java.util.Date.from(ldt.atZone(DateTimeConstant.VIETNAM_ZONE_ID).toInstant());
        }
        if (value instanceof java.time.LocalDate ld) {
            return java.util.Date.from(ld.atStartOfDay(DateTimeConstant.VIETNAM_ZONE_ID).toInstant());
        }
        return null;
    }

    private void autoSizeColumns(Sheet sheet, int columnCount) {
        for (int i = 0; i < columnCount; i++) {
            try {
                sheet.autoSizeColumn(i);
            } catch (Exception ex) {
                log.debug("Auto-size column {} failed: {}", i, ex.getMessage());
            }
        }
    }

    private static class TemplateStyles {
        private CellStyle title;
        private CellStyle header;
        private CellStyle text;
        private CellStyle integer;
        private CellStyle number;
        private CellStyle currency;
        private CellStyle date;
        private CellStyle dateTime;
        private CellStyle footer;

        public CellStyle getTitle() { return title; }
        public void setTitle(CellStyle title) { this.title = title; }
        public CellStyle getHeader() { return header; }
        public void setHeader(CellStyle header) { this.header = header; }
        public CellStyle getText() { return text; }
        public void setText(CellStyle text) { this.text = text; }
        public CellStyle getInteger() { return integer; }
        public void setInteger(CellStyle integer) { this.integer = integer; }
        public CellStyle getNumber() { return number; }
        public void setNumber(CellStyle number) { this.number = number; }
        public CellStyle getCurrency() { return currency; }
        public void setCurrency(CellStyle currency) { this.currency = currency; }
        public CellStyle getDate() { return date; }
        public void setDate(CellStyle date) { this.date = date; }
        public CellStyle getDateTime() { return dateTime; }
        public void setDateTime(CellStyle dateTime) { this.dateTime = dateTime; }
        public CellStyle getFooter() { return footer; }
        public void setFooter(CellStyle footer) { this.footer = footer; }
    }
}
