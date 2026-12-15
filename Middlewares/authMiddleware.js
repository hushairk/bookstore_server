const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  console.log("inside authentication middleware");

  const authorization = req.headers.authorization;
  const bearerToken =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;
  const token = bearerToken?.[1];

  if (!token) {
    return res.status(401).json("Authorization failed ....  Token is missing");
  }

  try {
    const jwtResponse = jwt.verify(token, process.env.JWTSECRET);
    console.log(jwtResponse);
    req.payload = jwtResponse.userEmail;
    req.role = jwtResponse.role;
    next();
  } catch (err) {
    return res.status(401).json("invalid token...please login");
  }
};
module.exports = authMiddleware;
