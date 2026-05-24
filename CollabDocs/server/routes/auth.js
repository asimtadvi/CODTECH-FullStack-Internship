const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/* =========================
   REGISTER
========================= */
router.post(
  "/register",
  async (req, res) => {
    try {
      let {
        username,
        email,
        password,
      } = req.body;

      /* CLEAN INPUT */
      username =
        username?.trim();
      email = email
        ?.trim()
        .toLowerCase();

      /* VALIDATION */
      if (
        !username ||
        !email ||
        !password
      ) {
        return res.status(400).json({
          message:
            "All fields are required",
        });
      }

      if (
        password.length < 6
      ) {
        return res.status(400).json({
          message:
            "Password must be at least 6 characters",
        });
      }

      /* CHECK EXISTING USER */
      const existingUser =
        await User.findOne({
          email,
        });

      if (
        existingUser
      ) {
        return res.status(400).json({
          message:
            "User already exists",
        });
      }

      /* HASH PASSWORD */
      const salt =
        await bcrypt.genSalt(
          10
        );

      const hashedPassword =
        await bcrypt.hash(
          password,
          salt
        );

      /* CREATE USER */
      const newUser =
        new User({
          username,
          email,
          password:
            hashedPassword,
        });

      await newUser.save();

      return res.status(201).json({
        message:
          "User registered successfully",
      });

    } catch (error) {
      console.error(
        "REGISTER ERROR:",
        error
      );

      /* DUPLICATE KEY */
      if (
        error.code ===
        11000
      ) {
        return res.status(400).json({
          message:
            "Email already registered",
        });
      }

      return res.status(500).json({
        message:
          "Server Error",
        error:
          error.message,
      });
    }
  }
);

/* =========================
   LOGIN
========================= */
router.post(
  "/login",
  async (req, res) => {
    try {
      let {
        email,
        password,
      } = req.body;

      email = email
        ?.trim()
        .toLowerCase();

      if (
        !email ||
        !password
      ) {
        return res.status(400).json({
          message:
            "All fields are required",
        });
      }

      const user =
        await User.findOne({
          email,
        });

      if (!user) {
        return res.status(400).json({
          message:
            "Invalid credentials",
        });
      }

      const isMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (
        !isMatch
      ) {
        return res.status(400).json({
          message:
            "Invalid credentials",
        });
      }

      const token =
        jwt.sign(
          {
            userId:
              user._id,
            username:
              user.username,
          },
          process.env
            .JWT_SECRET,
          {
            expiresIn:
              "7d",
          }
        );

      return res.status(200).json({
        message:
          "Login successful",
        token,
        user: {
          id: user._id,
          username:
            user.username,
          email:
            user.email,
        },
      });

    } catch (error) {
      console.error(
        "LOGIN ERROR:",
        error
      );

      return res.status(500).json({
        message:
          "Server Error",
        error:
          error.message,
      });
    }
  }
);

module.exports = router;