const { MongoClient, ObjectId } = require('mongodb');
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path'); // Import path module

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use(cors());
app.use(express.static(__dirname)); // Serve static files from the current directory

// Replace with your MongoDB connection string
const uri = "mongodb://localhost:27017"; // Modify if your MongoDB is hosted elsewhere
const client = new MongoClient(uri);

// Database and collection setup
const dbName = 'civicIssues';
let db;

// Connect to MongoDB
async function connectDB() {
    try {
        await client.connect();
        console.log('Connected to MongoDB');
        db = client.db(dbName);
    } catch (error) {
        console.error('Could not connect to MongoDB:', error);
    }
}

connectDB();

// Serve index.html on root URL
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html')); // Serve index.html
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Server is running on http://localhost:${port}`);
});

// Route to submit a complaint
app.post('/submitComplaint', async (req, res) => {
    console.log("Received complaint data:", req.body);

    const { email, name, description, status, createdAt, image } = req.body;
    const location = "Lat: 19.0673, Lon: 72.9892";

    const createdAtIST = createdAt ? new Date(createdAt).toISOString() : new Date().toISOString();
    const deadline = new Date(createdAtIST);
    deadline.setDate(deadline.getDate() + 7);

    try {
        const collection = db.collection('complaints');

        // Check complaints count for the user in the last 24 hours
        const twentyFourHoursAgo = new Date();
        twentyFourHoursAgo.setDate(twentyFourHoursAgo.getDate() - 1);

        const userComplaints = await collection.countDocuments({
            email: email,
            createdAt: { $gte: twentyFourHoursAgo.toISOString() } // Complaints in last 24 hours
        });

        if (userComplaints >= 2) {
            return res.status(400).json({ message: 'You have reached the daily limit of 2 complaints. Please try again tomorrow.' });
        }

        // Insert complaint if within limit
        const complaint = { email, name, description, status, createdAt: createdAtIST, deadline: deadline.toISOString(), image, location };
        const result = await collection.insertOne(complaint);

        res.status(200).json({ message: 'Complaint submitted successfully', result });
    } catch (error) {
        console.error('Error inserting complaint:', error);
        res.status(500).json({ message: 'Failed to submit complaint', error });
    }
});

// Route to fetch all complaints
app.get('/complaints', async (req, res) => {
    try {
        const collection = db.collection('complaints');
        const complaints = await collection.find({}).toArray();

        res.status(200).json(complaints);
    } catch (error) {
        console.error('Error fetching complaints:', error);
        res.status(500).json({ message: 'Failed to fetch complaints', error });
    }
});

// Route to mark a complaint as solved
app.put('/markAsSolved/:id', async (req, res) => {
    const complaintId = req.params.id;
    const { image } = req.body; // Receive solved image data if provided

    try {
        let updateData = { status: 'Solved' };
        if (image) {
            updateData.solvedImage = image; // Store solved image if provided
        }

        const result = await db.collection('complaints').updateOne(
            { _id: new ObjectId(complaintId) },
            { $set: updateData }
        );

        if (result.modifiedCount > 0) {
            res.status(200).json({ message: 'Complaint marked as solved' });
        } else {
            res.status(404).json({ message: 'Complaint not found' });
        }
    } catch (error) {
        console.error('Error marking complaint as solved:', error);
        res.status(500).json({ message: 'Failed to mark complaint as solved', error });
    }
});

// Close