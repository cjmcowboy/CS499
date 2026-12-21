
const mongoose = require("mongoose");
const Trip = mongoose.model("trips");
const User = mongoose.model("users");

// Only these fields can be changed through the API.
const allowedUpdateFields = [
    "name",
    "length",
    "start",
    "resort",
    "perPerson",
    "image",
    "description"
];

// Validate that required fields are present and contain valid values.
const validateTrip = (trip, isUpdate = false) => {
    const requiredFields = [
        "code",
        "name",
        "length",
        "start",
        "resort",
        "perPerson",
        "image",
        "description"
    ];

    if (!trip || typeof trip !== "object" || Array.isArray(trip)) {
        return "A valid trip object is required.";
    }

    if (!isUpdate) {
        for (const field of requiredFields) {
            if (trip[field] === undefined ||
                trip[field] === null ||
                trip[field] === "") {
                return field + " is required.";
            }
        }
    }

    if (trip.start !== undefined &&
        Number.isNaN(new Date(trip.start).getTime())) {
        return "A valid start date is required.";
    }

    if (trip.perPerson !== undefined &&
        !/^\d+(\.\d{1,2})?$/.test(String(trip.perPerson))) {
        return "Price must be a valid positive monetary amount.";
    }

    return null;
};

// Verify that the request belongs to an authenticated user.
const getUser = async (req, res, callback) => {
    try {
        if (!req.auth || !req.auth.email) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }

        const user = await User.findOne({
            email: req.auth.email
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return await callback(req, res, user);
    } catch (err) {
        return res.status(500).json({
            message: "Authentication lookup failed.",
            error: err.message
        });
    }
};

// GET: Retrieve all trips.
const getAllTrips = async (req, res) => {
    try {
        const trips = await Trip.find({}).exec();
        return res.status(200).json(trips);
    } catch (err) {
        return res.status(500).json({
            message: "Unable to retrieve trips.",
            error: err.message
        });
    }
};

// GET: Retrieve one trip by its code.
const getTripByCode = async (req, res) => {
    try {
        const trip = await Trip.findOne({
            code: req.params.tripCode
        }).exec();

        if (!trip) {
            return res.status(404).json({
                message: "That trip was not found."
            });
        }

        return res.status(200).json(trip);
    } catch (err) {
        return res.status(500).json({
            message: "Unable to retrieve trip.",
            error: err.message
        });
    }
};

// POST: Add a new trip.
const tripsAddTrip = async (req, res) => {
    return getUser(req, res, async () => {
        const validationError = validateTrip(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        try {
            const trip = await Trip.create({
                code: req.body.code,
                name: req.body.name,
                length: req.body.length,
                start: req.body.start,
                resort: req.body.resort,
                perPerson: req.body.perPerson,
                image: req.body.image,
                description: req.body.description
            });

            return res.status(201).json(trip);
        } catch (err) {
            return res.status(400).json({
                message: "Unable to create trip.",
                error: err.message
            });
        }
    });
};

// PUT: Update an existing trip.
const tripsUpdateTrip = async (req, res) => {
    return getUser(req, res, async () => {
        if (!req.body || typeof req.body !== "object" ||
            Array.isArray(req.body)) {
            return res.status(400).json({
                message: "A valid update object is required."
            });
        }

        const updates = {};

        for (const field of allowedUpdateFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields were provided for update."
            });
        }

        const validationError = validateTrip(updates, true);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        try {
            const trip = await Trip.findOneAndUpdate(
                { code: req.params.tripCode },
                { $set: updates },
                {
                    new: true,
                    runValidators: true
                }
            ).exec();

            if (!trip) {
                return res.status(404).json({
                    message: "Trip not found with code " +
                        req.params.tripCode
                });
            }

            return res.status(200).json(trip);
        } catch (err) {
            return res.status(400).json({
                message: "Unable to update trip.",
                error: err.message
            });
        }
    });
};

// DELETE: Remove a trip by its code.
const tripsDeleteTrip = async (req, res) => {
    return getUser(req, res, async () => {
        try {
            const trip = await Trip.findOneAndDelete({
                code: req.params.tripCode
            }).exec();

            if (!trip) {
                return res.status(404).json({
                    message: "Trip not found with code " +
                        req.params.tripCode
                });
            }

            return res.status(200).json({
                message: "Trip deleted successfully.",
                trip: trip
            });
        } catch (err) {
            return res.status(500).json({
                message: "Unable to delete trip.",
                error: err.message
            });
        }
    });
};

// GET: Find trips by code. Retains the existing array response.
const tripsFindCode = async (req, res) => {
    try {
        const trips = await Trip.find({
            code: req.params.tripCode
        }).exec();

        if (trips.length === 0) {
            return res.status(404).json({
                message: "Trip not found."
            });
        }

        return res.status(200).json(trips);
    } catch (err) {
        return res.status(500).json({
            message: "Unable to search for trip.",
            error: err.message
        });
    }
};

module.exports = {
    getAllTrips,
    getTripByCode,
    tripsAddTrip,
    tripsUpdateTrip,
    tripsDeleteTrip,
    tripsFindCode,
    getUser
};
