const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

const Document = require("./models/Document");
const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/authMiddleware");

dotenv.config();

const app = express();

/* =========================
   MIDDLEWARE
========================= */
app.use(cors());
app.use(express.json());

/* =========================
   HTTP SERVER
========================= */
const server = http.createServer(app);

/* =========================
   DATABASE
========================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() =>
    console.log(
      "MongoDB Connected"
    )
  )
  .catch((err) =>
    console.log(err)
  );

/* =========================
   ROUTES
========================= */
app.use(
  "/api/auth",
  authRoutes
);

/* =========================
   PROTECTED TEST ROUTE
========================= */
app.get(
  "/api/dashboard",
  authMiddleware,
  (req, res) => {
    res.status(200).json({
      message: `Welcome ${req.user.username}`,
      user: req.user,
    });
  }
);

/* =========================
   SOCKET.IO
========================= */
const io = new Server(
  server,
  {
    cors: {
      origin:
        "http://localhost:3000",
      methods: [
        "GET",
        "POST",
      ],
    },
  }
);

/* =========================
   FIND OR CREATE DOCUMENT
========================= */
async function findOrCreateDocument(
  id
) {
  if (id == null) return;

  const document =
    await Document.findById(
      id
    );

  if (document)
    return document;

  return await Document.create(
    {
      _id: id,
      title:
        "Untitled Document",
      data: "",
    }
  );
}

/* =========================
   SOCKET CONNECTION
========================= */
io.on(
  "connection",
  (socket) => {
    /* LOAD DOCUMENT */
    socket.on(
      "get-document",
      async (
        documentId
      ) => {
        const document =
          await findOrCreateDocument(
            documentId
          );

        socket.join(
          documentId
        );

        /* SEND FULL DOC */
        socket.emit(
          "load-document",
          {
            title:
              document.title,
            data:
              document.data,
          }
        );

        /* LIVE CHANGES */
        socket.on(
          "send-changes",
          (delta) => {
            socket.broadcast
              .to(
                documentId
              )
              .emit(
                "receive-changes",
                delta
              );
          }
        );

        /* SAVE DOCUMENT */
        socket.on(
          "save-document",
          async (
            documentData
          ) => {
            try {
              await Document.findByIdAndUpdate(
                documentId,
                {
                  title:
                    documentData.title ||
                    "Untitled Document",

                  data:
                    documentData.data,

                  updatedAt:
                    new Date(),
                },
                {
                  new: true,
                  upsert: true,
                }
              );
            } catch (
              error
            ) {
              console.log(
                "Socket save failed:",
                error
              );
            }
          }
        );
      }
    );
  }
);

/* =========================
   UPDATE DOCUMENT TITLE
========================= */
app.put(
  "/api/documents/:id/title",
  async (
    req,
    res
  ) => {
    try {
      const {
        title,
      } = req.body;

      const updatedDocument =
        await Document.findByIdAndUpdate(
          req.params.id,
          {
            title,
            updatedAt:
              new Date(),
          },
          {
            new: true,
            upsert: true,
          }
        );

      res.status(200).json(
        updatedDocument
      );

    } catch (error) {
      res.status(500).json({
        message:
          "Title update failed",
        error:
          error.message,
      });
    }
  }
);

/* =========================
   SAVE FULL DOCUMENT
========================= */
app.put(
  "/api/documents/:id",
  async (
    req,
    res
  ) => {
    try {
      const {
        title,
        data,
      } = req.body;

      const updatedDocument =
        await Document.findByIdAndUpdate(
          req.params.id,
          {
            title:
              title ||
              "Untitled Document",

            data,

            updatedAt:
              new Date(),
          },
          {
            new: true,
            upsert: true,
          }
        );

      res.status(200).json(
        updatedDocument
      );

    } catch (error) {
      res.status(500).json({
        message:
          "Document save failed",
        error:
          error.message,
      });
    }
  }
);

/* =========================
   GET ALL DOCUMENTS
========================= */
app.get(
  "/api/documents",
  async (
    req,
    res
  ) => {
    try {
      const documents =
        await Document.find().sort(
          {
            updatedAt: -1,
          }
        );

      res.status(200).json(
        documents
      );

    } catch (error) {
      res.status(500).json({
        message:
          "Failed to fetch documents",
        error:
          error.message,
      });
    }
  }
);

/* =========================
   DELETE DOCUMENT
========================= */
app.delete(
  "/api/documents/:id",
  async (
    req,
    res
  ) => {
    try {
      await Document.findByIdAndDelete(
        req.params.id
      );

      res.status(200).json({
        message:
          "Document deleted successfully",
      });

    } catch (error) {
      res.status(500).json({
        message:
          "Delete failed",
        error:
          error.message,
      });
    }
  }
);

/* =========================
   SERVER START
========================= */
server.listen(
  process.env.PORT ||
    5000,
  () => {
    console.log(
      `Server running on port ${
        process.env.PORT ||
        5000
      }`
    );
  }
);