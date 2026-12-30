package com.agribazaar.analytics;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class DataGovXmlFeedAdapterTest {

    @Test
    void parsesOfficialDataGovXmlRecordsCorrectly() {
        String sampleXml = """
                <?xml version="1.0"?>
                <result>
                  <status>ok</status>
                  <records>
                    <item>
                      <state>Karnataka</state>
                      <district>Kolar</district>
                      <market>Kolar APMC</market>
                      <commodity>Tomato</commodity>
                      <variety>Nattu</variety>
                      <grade>FAQ</grade>
                      <min_price>1800</min_price>
                      <max_price>2400</max_price>
                      <modal_price>2100</modal_price>
                      <arrival_date>30/12/2026</arrival_date>
                    </item>
                  </records>
                </result>
                """;

        DataGovXmlFeedAdapter adapter = new DataGovXmlFeedAdapter();
        List<Map<String, String>> rows = adapter.parseXmlRecords(sampleXml);

        assertEquals(1, rows.size());
        assertEquals("Karnataka", rows.get(0).get("state"));
        assertEquals("Kolar APMC", rows.get(0).get("market"));
        assertEquals("Tomato", rows.get(0).get("commodity"));
        assertEquals("2100", rows.get(0).get("modal_price"));
    }
}
