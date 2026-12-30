package com.agribazaar.analytics;

import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Official data.gov.in XML feed adapter (`format=xml`).
 * Parses `<result><records><item>...</item></records></result>` safely with XXE disabled.
 */
public class DataGovXmlFeedAdapter {

    public List<Map<String, String>> parseXmlRecords(String xmlContent) {
        if (xmlContent == null || xmlContent.isBlank()) {
            return List.of();
        }
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setExpandEntityReferences(false);

            Document doc = factory.newDocumentBuilder()
                    .parse(new ByteArrayInputStream(xmlContent.getBytes(StandardCharsets.UTF_8)));
            NodeList items = doc.getElementsByTagName("item");
            List<Map<String, String>> parsed = new ArrayList<>();

            for (int i = 0; i < items.getLength(); i++) {
                if (!(items.item(i) instanceof Element el)) continue;
                Map<String, String> row = new LinkedHashMap<>();
                NodeList children = el.getChildNodes();
                for (int j = 0; j < children.getLength(); j++) {
                    if (children.item(j) instanceof Element child) {
                        row.put(child.getTagName().toLowerCase(Locale.ROOT), child.getTextContent().trim());
                    }
                }
                if (!row.isEmpty()) {
                    parsed.add(row);
                }
            }
            return parsed;
        } catch (Exception ex) {
            throw new IllegalArgumentException("Failed to parse data.gov.in XML feed: " + ex.getMessage(), ex);
        }
    }
}
