const adminMiddleware=(req,res,next)=>{
    if(req.role!=="admin"){
        return res.status(403).json("Admin access required")
    }
    next()
}

module.exports=adminMiddleware