import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",

  withCredentials: true,

  headers: {
    "Content-Type": "application/json"
  },

  timeout: 15000
});

export default API;