import express from 'express';
import "dotenv/config";
import cors from "cors";
import { MongoClient } from 'mongodb';

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());


const client = new MongoClient(process.env.MONGODB_URI);
export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

const mongoClient = await connectToMongoDB();
const db = mongoClient.db("wed_paln");
const servicesCollection = db.collection("services");




app.get('/', (req, res) => {
  res.send('Hello World!');
});


app.post("/add-service", (req, res) => {
  const service = req.body;
  const result = servicesCollection.insertOne(service);
  res.send(result);
  
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});