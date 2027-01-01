import { describe, expect, it } from "vitest";
import { overallHealthBadge, quakeSeverityLabel, type IntelStatusDoc } from "./intel";

describe("intel helpers", () => {
  it("maps USGS quake severity to accessible uppercase labels", () => {
    expect(quakeSeverityLabel("minor")).toBe("MINOR");
    expect(quakeSeverityLabel("light")).toBe("LIGHT");
    expect(quakeSeverityLabel("moderate")).toBe("MODERATE");
    expect(quakeSeverityLabel("strong")).toBe("STRONG");
  });

  it("reports Live when active feeds are ok and non-stale", () => {
    const doc: IntelStatusDoc = {
      service: "india-intel-worker",
      version: "1.0.0",
      checkedAtUTC: "2027-01-01T19:00:00Z",
      checkedAtIST: "02 Jan 2027, 00:30 IST",
      cronSchedule: "*/15 * * * *",
      feeds: [
        {
          id: "usgs-quakes",
          name: "USGS",
          status: "ok",
          stale: false,
          count: 10,
          fetchedAtIST: "02 Jan 2027, 00:30 IST",
          sourceUpdatedAtIST: "02 Jan 2027, 00:15 IST",
          licence: "Public Domain",
          attribution: "USGS",
          commercialUse: true,
          url: "https://earthquake.usgs.gov/",
        },
        {
          id: "nasa-firms",
          name: "NASA FIRMS",
          status: "disabled",
          stale: false,
          count: 0,
          fetchedAtIST: "02 Jan 2027, 00:30 IST",
          sourceUpdatedAtIST: null,
          licence: "Public Domain",
          attribution: "NASA",
          commercialUse: true,
          url: "https://firms.modaps.eosdis.nasa.gov/",
        },
      ],
    };
    expect(overallHealthBadge(doc, false)).toEqual({ label: "Live", tone: "ok" });
  });

  it("reports Degraded when an active feed is stale and Offline on fetch failure", () => {
    expect(overallHealthBadge(null, true)).toEqual({ label: "Offline", tone: "warn" });
    const degradedDoc: IntelStatusDoc = {
      service: "india-intel-worker",
      version: "1.0.0",
      checkedAtUTC: "2027-01-01T19:00:00Z",
      checkedAtIST: "02 Jan 2027, 00:30 IST",
      cronSchedule: "*/15 * * * *",
      feeds: [
        {
          id: "usgs-quakes",
          name: "USGS",
          status: "degraded",
          stale: true,
          count: 10,
          fetchedAtIST: "02 Jan 2027, 00:30 IST",
          sourceUpdatedAtIST: "01 Jan 2027, 23:00 IST",
          licence: "Public Domain",
          attribution: "USGS",
          commercialUse: true,
          url: "https://earthquake.usgs.gov/",
        },
      ],
    };
    expect(overallHealthBadge(degradedDoc, false)).toEqual({ label: "Degraded", tone: "warn" });
  });
});
