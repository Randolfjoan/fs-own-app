const mongoose = require('mongoose')
const Todo = require('./models/Todo')
const { MONGO_URL } = require('../util/config')

const connectMongo = async () => {
  if (!MONGO_URL || mongoose.connection.readyState !== 0) {
    return
  }

  try {
    await mongoose.connect(MONGO_URL, {
      serverSelectionTimeoutMS: 5000
    })
    console.log('Connected to MongoDB')
  } catch (err) {
    console.error('MongoDB connection error:', err.message)
  }
}

const disconnectMongo = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
  }
}

const getMongoStatus = () => {
  if (!MONGO_URL) return 'disabled'
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected'
    case 2:
      return 'connecting'
    default:
      return 'disconnected'
  }
}

if (MONGO_URL && process.env.NODE_ENV !== 'test') {
  connectMongo()
}

module.exports = {
  Todo,
  connectMongo,
  disconnectMongo,
  getMongoStatus
}
