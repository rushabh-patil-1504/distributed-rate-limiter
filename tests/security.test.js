const express = require("express");
const helmet = require("helmet");
const request = require("supertest");

describe("Security Tests", () => {
    let app;

    beforeEach(() => {
        app = express();

        app.use(helmet());
        app.use(express.json());

        app.post("/test", (req, res) => {
            res.status(200).json({
                success: true
            });
        });

        app.use((err, req, res, next) => {
            if (
                err instanceof SyntaxError &&
                err.status === 400 &&
                "body" in err
            ) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: "INVALID_JSON",
                        message: "Request contains invalid JSON."
                    }
                });
            }

            next(err);
        });
    });

    test("should include Helmet security headers", async () => {
        const response = await request(app).post("/test").send({});

        expect(response.status).toBe(200);
        expect(response.headers["x-content-type-options"]).toBe("nosniff");
        expect(response.headers["x-frame-options"]).toBeDefined();
    });

    test("should reject malformed JSON", async () => {
        const response = await request(app)
            .post("/test")
            .set("Content-Type", "application/json")
            .send('{"name":');

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe("INVALID_JSON");
    });
});