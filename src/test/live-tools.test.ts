import { describe, expect, it } from "vitest";

import { normalizeLivePayload } from "@/lib/osint/live-tools";

describe("live payload formatting", () => {
  it("cleans Ayushman output, removes duplicate beneficiary & 1-suffixes, and extracts photo", () => {
    const samplePhoto = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    const beneficiary = {
      name: "Sample Person",
      pmjay_id: "PMJAY001",
      eligible: "ELIGIBLE",
      card_holder: "ACTIVE",
      abha_id: "26-0000-0000-0001",
      aadhaar_last_six: "000001",
      gender: "M",
      age: "1971",
      year_of_birth: "1971",
      relation_with_head: "REL09",
      address: ", Vill Demo, Dist Sample",
      scheme: "PMJAY-SECC",
      photo_data_uri: samplePhoto,
      photo_url: `/api/ayushman/photo?data=${encodeURIComponent(samplePhoto)}`,
    };

    const result = normalizeLivePayload("aadhaar", {
      ok: true,
      search_status: "SUCCESS",
      error_code: "BIS200",
      cards: [
        {
          ration_card_number: "201700701160000016600122",
          state_name: "JHARKHAND",
          beneficiaries: [beneficiary],
        },
      ],
      beneficiaries: [beneficiary],
      query: { identifier: "123456789012", id_type: "aadhaar" },
    });

    expect(result.photos).toEqual([samplePhoto]);
    const labels = result.fields.map((field) => field.label);
    const values = result.fields.map((field) => field.value);

    expect(labels.some((label) => /\b1\b/.test(label))).toBe(false);
    expect(labels).not.toContain("Photo Data Uri");
    expect(labels).not.toContain("Photo Url");
    expect(values.some((value) => value.includes("base64"))).toBe(false);
    expect(labels.filter((label) => label === "Name")).toHaveLength(1);
    expect(result.fields.find((field) => field.label === "Address")?.value).toBe(
      "Vill Demo, Dist Sample",
    );
  });

  it("cleans Truecaller output and moves image into photos", () => {
    const result = normalizeLivePayload("number", {
      ok: true,
      data: {
        data: [
          {
            name: "Sample Caller",
            gender: "UNKNOWN",
            image: "https://example.com/avatar.jpg",
            phones: [{ e164Format: "+919876543210", carrier: "DemoTel", numberType: "MOBILE" }],
            addresses: [{ city: "Ranchi", countryCode: "IN", timeZone: "+05:30" }],
            internetAddresses: [{ id: "caller@example.com", service: "email" }],
          },
        ],
      },
    });

    expect(result.photos).toEqual(["https://example.com/avatar.jpg"]);
    expect(result.fields).toEqual([
      { label: "Name", value: "Sample Caller" },
      { label: "Gender", value: "UNKNOWN" },
      { label: "Phone", value: "+919876543210" },
      { label: "Carrier", value: "DemoTel" },
      { label: "Line Type", value: "MOBILE" },
      { label: "Location", value: "Ranchi, IN" },
      { label: "Timezone", value: "+05:30" },
      { label: "Email", value: "caller@example.com" },
    ]);
  });
});
