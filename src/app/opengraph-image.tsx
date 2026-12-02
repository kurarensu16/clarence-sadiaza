import { ImageResponse } from "next/og";

export const alt = "Clarence Sadiaza — Software Developer Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const EXPLORER_FILES = [
  "about.tsx",
  "experience.json",
  "stack.config.ts",
  "projects/index.tsx",
  "certifications.md",
  "contact.ts",
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#090a0d",
          color: "#f3f5f9",
          fontFamily: "sans-serif",
          border: "1px solid #2c3240",
        }}
      >
        {/* Top IDE Title Bar */}
        <div
          style={{
            height: 54,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            borderBottom: "1px solid #2c3240",
            backgroundColor: "#090a0d",
            fontSize: 18,
            color: "#8792a6",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #414a5e",
                backgroundColor: "#151820",
                color: "#6aa8ff",
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              {"</>"}
            </div>
            <span style={{ color: "#f3f5f9", fontWeight: 600 }}>
              clarence-sadiaza
            </span>
            <span>— portfolio</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "4px 12px",
              border: "1px solid #2c3240",
              backgroundColor: "#101218",
              color: "#b8c1d1",
              fontSize: 15,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                backgroundColor: "#53d699",
              }}
            />
            <span>Available for work</span>
          </div>
        </div>

        {/* Main Split */}
        <div style={{ display: "flex", flex: 1 }}>
          {/* Left Explorer Sidebar */}
          <div
            style={{
              width: 290,
              display: "flex",
              flexDirection: "column",
              borderRight: "1px solid #2c3240",
              backgroundColor: "#101218",
              padding: "24px 0",
            }}
          >
            <div
              style={{
                padding: "0 24px 14px",
                fontSize: 13,
                letterSpacing: 2,
                color: "#8792a6",
              }}
            >
              EXPLORER
            </div>
            {EXPLORER_FILES.map((file, idx) => (
              <div
                key={file}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 24px",
                  fontSize: 17,
                  backgroundColor: idx === 0 ? "#1f2533" : "transparent",
                  color: idx === 0 ? "#f3f5f9" : "#b8c1d1",
                  borderLeft:
                    idx === 0 ? "3px solid #6aa8ff" : "3px solid transparent",
                }}
              >
                {file}
              </div>
            ))}
          </div>

          {/* Right Editor Content */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "48px 64px",
              backgroundColor: "#151820",
            }}
          >
            <div
              style={{
                fontSize: 16,
                color: "#6aa8ff",
                letterSpacing: 1,
                marginBottom: 14,
              }}
            >
              clarence-sadiaza / about.tsx
            </div>

            <div
              style={{
                fontSize: 60,
                fontWeight: 700,
                letterSpacing: -1.5,
                color: "#f3f5f9",
                lineHeight: 1.1,
              }}
            >
              Clarence Sadiaza
            </div>

            <div
              style={{
                marginTop: 14,
                fontSize: 28,
                color: "#6aa8ff",
              }}
            >
              Full-Stack Software Engineer
            </div>

            <div
              style={{
                marginTop: 26,
                paddingLeft: 20,
                borderLeft: "3px solid #6aa8ff",
                fontSize: 21,
                color: "#b8c1d1",
                lineHeight: 1.5,
              }}
            >
              Building fast web applications, clean systems, and developer
              tools.
            </div>

            <div
              style={{
                marginTop: 34,
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              {["TypeScript", "Next.js", "React", "Convex", "Tailwind CSS"].map(
                (tech) => (
                  <div
                    key={tech}
                    style={{
                      padding: "8px 16px",
                      border: "1px solid #414a5e",
                      backgroundColor: "#101218",
                      color: "#f3f5f9",
                      fontSize: 16,
                    }}
                  >
                    {tech}
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Bottom Status Bar */}
        <div
          style={{
            height: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            borderTop: "1px solid #2c3240",
            backgroundColor: "#090a0d",
            fontSize: 14,
            color: "#8792a6",
          }}
        >
          <span>main · Interactive IDE Workspace</span>
          <span>TypeScript React · UTF-8</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
