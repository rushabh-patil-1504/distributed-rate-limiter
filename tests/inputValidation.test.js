const express = require("express");
const request = require("supertest");
const { validateLoginInput } = require("../src/middleware/validateInput");

describe("Input Validation", () => {

    let app;

    beforeEach(() => {
        app = express();

        app.use(express.json());

        app.post(
            "/login",
            validateLoginInput,
            (req, res) => {
                res.status(200).json({
                    success: true,
                    message: "Input validation successful."
                });
            }
        );
    });

    test("should reject invalid email", async () => {
        const response = await request(app)
            .post("/login")
            .send({
                email: "invalid-email",
                password: "password123"
            });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    test("should reject missing password", async () => {
        const response = await request(app)
            .post("/login")
            .send({
                email: "test@example.com"
            });

        expect(response.status).toBe(400);
    });

    test("should reject short password", async () => {
        const response = await request(app)
            .post("/login")
            .send({
                email: "test@example.com",
                password: "123"
            });

        expect(response.status).toBe(400);
    });

    test("should accept valid input", async () => {
        const response = await request(app)
            .post("/login")
            .send({
                email: "test@example.com",
                password: "password123"
            });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });

});