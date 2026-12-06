import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL;

export const fetchStudents = async () => {
  const response = await axios.get(`${BASE_URL}/students`);
  return response.data;
};

export const registerStudent = async (student) => {
  await axios.post(`${BASE_URL}/register`, student);
};

export const deleteStudent = async (id) => {
  await axios.delete(`${BASE_URL}/students/${id}`);
};
