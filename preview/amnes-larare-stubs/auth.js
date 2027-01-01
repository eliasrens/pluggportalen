// Preview-stub för src/auth.js (#673): inloggad lärare, ingen Firebase.
export const isTeacher = () => true;
export const isAdmin = () => true;
export const signInTeacher = async () => true;
export const signOutCurrent = () => {};
export const takeSessionLostNotice = () => null;
export const currentStudentId = () => null;
export const getSession = () => ({ role: "teacher" });
export const onAuthChange = () => () => {};
