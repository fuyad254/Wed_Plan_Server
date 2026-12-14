import express from "express";
import "dotenv/config";
import cors from "cors";
import { MongoClient, ObjectId } from "mongodb";
import { Stripe } from "stripe";

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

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
const bookingCollection = db.collection("booking");
const usersCollection = db.collection("user");
const sessionCollection = db.collection("session");
const paymentsCollection = db.collection("payments");

app.get("/", (req, res) => {
  res.send("Hello World!");
});

//medilweares

// token check
 const verifyToken= async(req, res, next)=>{
  const authHeader= req.headers.authorization;
  if(!authHeader){
    res.status(401).send({massage: 'Unauthorized'})
    return
  }

  const token= authHeader.split(' ')[1];

  if(!token){
    res.status(401).send({massage: 'Unauthorized'})
    return
  }

  const sessionQuery= {token}

  const session= await sessionCollection.findOne(sessionQuery)
  if(!session){
    res.status(401).send({massage: 'Unauthorized'})
    return
  }

  const userId= session.userId

  const userQuery= {_id : new ObjectId(userId)}
  const user= await usersCollection.findOne(userQuery)

  if(!user){
    res.status(401).send({massage: 'Unauthorized'})
    return
  }

  req.user= user
  next()

 }

 // customer role check
 const verifyCustomer= async(req, res, next)=>{
  const userRole= req.user.role
  if(userRole!=="customer"){
    res.status(403).send({massage: 'Forbiden'})
    return
  }
  next()
 }

 // vendor role check
 const verifyVendor= async(req, res, next)=>{
  const userRole= req.user.role
  if(userRole!=="vendor"){
    res.status(403).send({massage: 'Forbiden'})
    return
  }
  next()
 }

 // admin role check
 const verifyAdmin= async(req, res, next)=>{
  const userRole= req.user.role
  if(userRole!=="admin"){
    res.status(403).send({massage: 'Forbiden'})
    return
  }
  next()
 }


// public get all services
app.get("/api/services", async (req, res) => {

  const query={ isAvailable: true, isActive: true, status: "approved" }
  if(req.query){
    if(req.query.category){
      query.category= req.query.category
    }
    if(req.query.location){
      query.location= req.query.location
    }
    if(req.query.search){
      query.$or= [
        {serviceName: {$regex: req.query.search, $options: 'i'}},
        {vendorName: {$regex: req.query.search, $options: 'i'}},
        {description: {$regex: req.query.search, $options: 'i'}}
      ];
    }

  }

  const result = await servicesCollection.find(query).toArray();
  res.send(result);
});

//letest 6 services for homepage
app.get('/api/services/letest', async(req,res)=>{
  const query={ isAvailable: true, isActive: true, status: "approved" }
  const result = await servicesCollection.find(query).sort({ createdAt: -1 }).limit(6).toArray();
  res.send(result);
})


app.get("/api/services/count/:id", async (req, res) => {
  const { id } = req.params;
  const query = { vendorId: id };
  const result = await servicesCollection.countDocuments(query);
  res.send({ count: result });
});

//get service detail
app.get("/api/services/:id",verifyToken, async (req, res) => {
  const { id } = req.params;
  const query = { _id: new ObjectId(id) };
  const result = await servicesCollection.findOne(query);
  res.send(result);
});

//vendor create service
app.post("/add-service",verifyToken, verifyVendor, (req, res) => {
  const service = req.body;
  const result = servicesCollection.insertOne(service);
  res.send(result);
});

//Customer create booking request
app.post("/api/customar/booking",verifyToken,verifyCustomer, (req, res) => {
  const booking = req.body;
  const result = bookingCollection.insertOne(booking);
  res.send(result);
});

//payment related apis
app.post("/api/payment/checkout-verify",verifyToken,verifyVendor, async (req, res) => {
  const { sessionId } = req.body;

  if (!sessionId) {
    return res.send({ success: false, massage: "Session is required" });
  }
  const { status, customer_email, payment_status, payment_intent, metadata } =
    await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items", "payment_intent"],
    });

  if (status === "complete" && payment_status === "paid") {
    const sessionQuery = { sessionId };
    const existingPayment = await paymentsCollection.findOne(sessionQuery);
    if (existingPayment) {
      return res.send({
        success: false,
        massage: "Payment is alrady verified",
      });
    }

    const payment = {
      sessionId,
      status,
      customer_email,
      payment_status,
      payment_intent,
      payment_date: new Date(),
      userId: metadata.userId,
    };

    const result = await paymentsCollection.insertOne(payment);

    const query = { _id: new ObjectId(metadata.userId) };
    const updatedDoc = {
      $set: {
        subscriptionPlan: "premium",
      },
    };

    const updateResult = await usersCollection.updateOne(query, updatedDoc);

    res.send({ success: true, result, updateResult });
    return;
  }

  res.send({ success: false });
});



//Customer get his booking
app.get("/api/customer/bookings/:id",verifyToken,verifyCustomer, async (req, res) => {
  const { id } = req.params;
  const query = { customerId: id };
  const result = await bookingCollection.find(query).toArray();
  res.send(result);
});

//vendor get services by his publish
app.get("/api/vendor/services/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;
  const query = { vendorId: id };
  const service = await servicesCollection.find(query).toArray();
  res.send(service);
});

// admin get all service
app.get("/api/admin/services",verifyToken,verifyAdmin, async (req, res) => {
  const result = await servicesCollection.find({}).toArray();
  res.send(result);
});

//admin get users information
app.get("/api/admin/users",verifyToken,verifyAdmin, async (req, res) => {
  const result = await usersCollection.find({}).toArray();
  res.send(result);
});

//admin get payment information on admin dashboard
app.get("/api/admin/transactions",verifyToken,verifyAdmin, async (req, res) => {
  const result = await paymentsCollection.find({}).toArray();
  res.send(result);
});

//vendor get service data on dashboard overview
app.get("/api/vendor/overview/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;

  const query = { vendorId: id };
  const serviceCount = await servicesCollection.countDocuments(query);

  const query2 = {isActive: true, isAvailable: true, vendorId: id, status: "approved" };
  const activeServiceCount= await servicesCollection.countDocuments(query2)

  const query3= {vendorId: id, status: "Pending" };
  const pendingServiceCount= await servicesCollection.countDocuments(query3)

  const query4= {vendorId: id, status: "approved" };
  const acceptedServiceCount= await servicesCollection.countDocuments(query4)

  const query5= {_id: new ObjectId(id)};
  const {subscriptionPlan}= await usersCollection.findOne(query5)

  res.send({serviceCount: serviceCount, activeServiceCount: activeServiceCount, pendingServiceCount: pendingServiceCount, acceptedServiceCount: acceptedServiceCount, subscriptionPlan:subscriptionPlan});
});


//customer get booking data on dashboard overview
app.get('/api/customer/overview/:id',verifyToken,verifyCustomer, async(req,res)=>{
  const {id}= req.params;

  const query= {customerId: id};
  const bookingCount= await bookingCollection.countDocuments(query);

  const query2= {customerId: id, status: "pending"}
  const pendingBookingCount= await bookingCollection.countDocuments(query2);

  const query3= {customerId: id, status: "accepted"}
  const acceptedBookingCount= await bookingCollection.countDocuments(query3);

  const query4= {customerId: id, status: "rejected"}
  const rejectedBookingCount= await bookingCollection.countDocuments(query4);

  res.send({bookingCount: bookingCount, pendingBookingCount: pendingBookingCount, acceptedBookingCount:acceptedBookingCount, rejectedBookingCount:rejectedBookingCount})
})

//admin get user and service data on dashboard overview
app.get('/api/admin/overview',verifyToken,verifyAdmin, async(req,res)=>{

  const allRegisteredUser= await usersCollection.countDocuments();

  const query= {role: "vendor"}
  const vendorsCount= await usersCollection.countDocuments(query);

  const query2= {role: "customer"}
  const customersCount= await usersCollection.countDocuments(query2);

  const allService= await servicesCollection.countDocuments()

  const query3= {status: "Pending" };
  const pendingServiceCount= await servicesCollection.countDocuments(query3)

  const allTransaction= await paymentsCollection.countDocuments()


  res.send({allRegisteredUser: allRegisteredUser, vendorsCount:vendorsCount,customersCount:customersCount, allService:allService, pendingServiceCount:pendingServiceCount, allTransaction:allTransaction})
})

// vendor get booking request data
app.get("/api/vendor/booking-request/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;
  const query = { vendorId: id };
  const booking = await bookingCollection.find(query).toArray();
  res.send(booking);
  
});

//vendor update service
app.patch("/api/vendor/services/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  const filter = { _id: new ObjectId(id) };
  const update = { $set: updateData };
  const result = await servicesCollection.updateOne(filter, update);
  res.send(result);
});

//vendor update booking request status
app.patch("/api/vendor/booking-status/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  const filter = { _id: new ObjectId(id) };
  const update = { $set: updateData };
  const result = await bookingCollection.updateOne(filter, update);
  res.send(result);
});

//admin update service stutas
app.patch("/api/admin/services/:id",verifyToken,verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  const filter = { _id: new ObjectId(id) };
  const update = { $set: updateData };
  const result = await servicesCollection.updateOne(filter, update);
  res.send(result);
});

//admin update user active status block
app.patch("/api/admin/users/:id",verifyToken,verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  const filter = { _id: new ObjectId(id) };
  const update = { $set: updateData };
  const result = await usersCollection.updateOne(filter, update);
  res.send(result);
});

//vendor delete service
app.delete("/api/vendor/services/:id",verifyToken,verifyVendor, async (req, res) => {
  const { id } = req.params;
  const filter = { _id: new ObjectId(id) };
  const result = await servicesCollection.deleteOne(filter);
  res.send(result);
});

//customer cencel booking service if it is pending
app.delete("/api/customer/booking/:id",verifyToken,verifyCustomer, async (req, res) => {
  const { id } = req.params;
  const filter = { _id: new ObjectId(id) };
  const result = await bookingCollection.deleteOne(filter);
  res.send(result);
});

//admin delete service
app.delete("/api/admin/services/:id",verifyToken,verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const filter = { _id: new ObjectId(id) };
  const result = await servicesCollection.deleteOne(filter);
  res.send(result);
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

export default app;