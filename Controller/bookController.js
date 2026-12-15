const books=require('../Models/bookModel')
const stripe=require('stripe')(process.env.STRIPEKEY)
const {GoogleGenerativeAI} =require('@google/generative-ai')

exports.addBookController=async (req,res)=>{
    console.log("inside add book controller");
    
    const {title,author,pages,imageUrl,price,discountPrice,abstract,publisher,isbn,language,category}=req.body

    const uploadImages= req.files.map(item=>item.filename)

    const sellerEmail=req.payload

    console.log(title,author,pages,imageUrl,price,discountPrice,abstract,publisher,isbn,language,category,uploadImages,sellerEmail);
    
    const existingBook=await books.findOne({title,sellerEmail})
    if(existingBook){
        res.status(409).json("Book already exist...operation denied")
    }
    else{
        const newBook=await books.create({title,author,pages,imageUrl,price,discountPrice,abstract,publisher,isbn,language,category,uploadImages,sellerEmail})
        res.status(200).json(newBook)
    }
}

//get latest 4 books

exports.getHomePageBookController=async(req,res)=>{
    console.log("inside getHomePageBookController");
    const homebooks=await books.find({status:"Approved",buyerEmail:{$in:["",null]}}).sort({_id:-1}).limit(4)
    res.status(200).json(homebooks)
    

}   

//get all books apart from login user

exports.getBooksPageBookController=async(req,res)=>{
    console.log("inside getBooksPageBookController");
    const loginUserMail=req.payload
    const searchKey=typeof req.query.search==="string" ? req.query.search.trim() : ''
    const escapedSearchKey=searchKey.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
    const allbooks=await books.find({
        sellerEmail:{$ne:loginUserMail},
        status:"Approved",
        buyerEmail:{$in:["",null]},
        title:{$regex:escapedSearchKey,$options:'i'}
    })
    res.status(200).json(allbooks)

}


//display book uploaded by login user

exports.getUserBookController=async(req,res)=>{
    console.log("inside getUserBookController");
    const loginUserMail=req.payload
    const userbooks=await books.find({sellerEmail:loginUserMail})
    res.status(200).json(userbooks)

}

// get user bought book

exports.getUserBoughtBookController=async(req,res)=>{
    console.log("inside getUserBoughtBookController");
    const loginUserMail=req.payload
    const userboughtbooks=await books.find({buyerEmail:loginUserMail})
    res.status(200).json(userboughtbooks)

}

//get single book
exports.getSingleBookController=async(req,res)=>{
    console.log("inside getSingleBookController");
    const {id}=req.params
    const bookDetails=await books.findOne({_id:id,status:"Approved",buyerEmail:{$in:["",null]}})
    if(!bookDetails){
        return res.status(404).json("Book not found or already purchased")
    }
    res.status(200).json(bookDetails)

}

//get remove book
exports.getRemoveBookController=async(req,res)=>{
    console.log("inside getRemoveBookController");
    const {id}=req.params
    const dltBook=await books.findOneAndDelete({_id:id,sellerEmail:req.payload})
    if(!dltBook){
        return res.status(404).json("Book not found or you do not own it")
    }
    res.status(200).json(dltBook)

}

exports.bookpaymentController=async(req,res)=>{
    console.log("inside bookpaymentController");
    const {id}=req.params
    const loginUserMail=req.payload
    const bookDetails=await books.findOne({_id:id,status:"Approved",buyerEmail:{$in:["",null]}})
    if(!bookDetails){
        return res.status(404).json("Book not found")
    }
    if(!process.env.STRIPEKEY){
        return res.status(500).json("Stripe is not configured. Set STRIPEKEY in the server environment.")
    }
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)

const session = await stripe.checkout.sessions.create({
  line_items: [
    {
      price_data: {
        currency:'usd',
        product_data:{
            name:bookDetails.title
        },
        unit_amount:Math.round(bookDetails.discountPrice*100)
      },
      quantity:1 
    },
  ],
  mode: 'payment',
  metadata:{
    bookId:id,
    buyerEmail:loginUserMail
  },
  success_url:`http://localhost:5173/success?session_id={CHECKOUT_SESSION_ID}`,
  cancel_url:'http://localhost:5173/cancel'
});
console.log(session);
res.status(200).json({checkoutURL:session.url})

}

exports.completeBookPaymentController=async(req,res)=>{
    const {sessionId}=req.body
    const loginUserMail=req.payload
    if(typeof sessionId!=="string" || !sessionId){
        return res.status(400).json("A Stripe checkout session ID is required")
    }

    const session=await stripe.checkout.sessions.retrieve(sessionId)
    const bookId=session.metadata?.bookId || session.metadata?.booID
    if(session.payment_status!=="paid" || session.mode!=="payment"){
        return res.status(409).json("Payment has not been completed")
    }
    if(session.metadata?.buyerEmail!==loginUserMail || !bookId){
        return res.status(403).json("This payment does not belong to the logged-in user")
    }

    const purchasedBook=await books.findOneAndUpdate(
        {_id:bookId,buyerEmail:{$in:["",null]}},
        {$set:{buyerEmail:loginUserMail}},
        {new:true}
    )
    if(purchasedBook){
        return res.status(200).json({success:true,book:purchasedBook})
    }

    const existingPurchase=await books.findOne({_id:bookId,buyerEmail:loginUserMail})
    if(existingPurchase){
        return res.status(200).json({success:true,book:existingPurchase})
    }

    return res.status(409).json("This book is no longer available")
}



exports.getAdminBooksController=async(req,res)=>{
    const allBooks=await books.find().sort({_id:-1})
    return res.status(200).json(allBooks)
}

exports.updateBookStatusController=async(req,res)=>{
    const {id}=req.params
    const {status}=req.body
    if(!["Approved","Rejected"].includes(status)){
        return res.status(400).json("Status must be Approved or Rejected")
    }

    const updatedBook=await books.findByIdAndUpdate(
        id,
        {$set:{status}},
        {new:true,runValidators:true}
    )
    if(!updatedBook){
        return res.status(404).json("Book not found")
    }
    return res.status(200).json(updatedBook)
}



// get book abstract
exports.generateBookAbstractController=async(req,res)=>{
    console.log("inside generateBookAbstractController");

    const {title}=req.body
    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ success: false, message: 'A book title is required.' })
    }

    if (!process.env.GEMINI_API) {
        return res.status(500).json({ success: false, message: 'Book abstract generation is not configured on the server.' })
    }

    try {
        const genAI=new GoogleGenerativeAI(process.env.GEMINI_API)
        const model=genAI.getGenerativeModel({
            model:'gemini-3.5-flash-lite'
        })
        const result=await model.generateContent(`Give me a short abstract of the book ${title.trim()} as plain text`)
        const content=result.response.text()

        return res.status(200).json({
            success:true,
            content
        })
    } catch (error) {
        console.error('Book abstract generation failed:', error.message)
        return res.status(502).json({
            success:false,
            message:`Book abstract generation failed: ${error.message}`
        })
    }

}