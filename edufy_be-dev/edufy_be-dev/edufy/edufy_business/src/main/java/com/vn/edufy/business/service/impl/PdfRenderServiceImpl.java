package com.vn.edufy.business.service.impl;

import com.itextpdf.html2pdf.ConverterProperties;
import com.itextpdf.html2pdf.HtmlConverter;
import com.vn.edufy.business.exception.SignatureStampErrorCode;
import com.vn.edufy.business.exception.SignatureStampException;
import com.vn.edufy.business.service.PdfRenderService;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;

@Service
public class PdfRenderServiceImpl implements PdfRenderService {

    @Override
    public byte[] renderHtmlToPdf(String html) {
        if (html == null || html.isBlank()) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.INVALID_INPUT,
                    "HTML content must not be blank"
            );
        }

        try (ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            ConverterProperties properties = new ConverterProperties();
            HtmlConverter.convertToPdf(html, outputStream, properties);
            return outputStream.toByteArray();
        } catch (Exception ex) {
            throw new SignatureStampException(
                    SignatureStampErrorCode.PDF_PROCESSING_ERROR,
                    "Unable to render HTML to PDF",
                    ex
            );
        }
    }
}
