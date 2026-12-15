// const express=require('express')
// const userController=require('../controller/userController')
// const bookController = require('../Controller/bookController')
// const authMiddleware=require('../Middlewares/authMiddleware')
// const multerMiddleware=require('../Middlewares/multerMiddleware')

// //to set up routes outside express server,create Object for Router class in express
// const router=new express.Router()

// //register
// router.post('/register',userController.registerController)
// router.post('/login',userController.loginController)
// router.post('/google-login',userController.googleLogin)
// router.get('/homebooks', bookController.getHomePageBookController);


// //------------authorized user------

// router.put('/user/edit/:id',authMiddleware,multerMiddleware.single('picture'),userController.userEditController)
// router.post('/add-book', authMiddleware, multerMiddleware.array('uploadImages'), bookController.addBookController)
// // router.get('/homebooks', bookController.getHomePageBookController)
// router.get('/all-books', authMiddleware, bookController.getUserBookController)
// router.get('/user-books', authMiddleware, bookController.getBooksPageBookController)


// module.exports=router






const express=require('express')
const userController=require('../controller/userController')
const bookController=require('../Controller/bookController')
const authMiddleware=require('../Middlewares/authMiddleware')
const adminMiddleware=require('../Middlewares/adminMiddleware')
const multerMiddleware=require('../Middlewares/multerMiddleware')

//to set up routes outside express server,create Object for Router class in express
const router=new express.Router()

//register
router.post('/register',userController.registerController)
router.post('/login',userController.loginController)
router.post('/google-login',userController.googleLogin)
router.get('/homebooks',bookController.getHomePageBookController);


//------------authorized user------

router.put('/user/edit/:id',authMiddleware,multerMiddleware.single('picture'),userController.userEditController)
router.post('/add-book',authMiddleware,multerMiddleware.array('uploadImages', 3),bookController.addBookController)
router.get('/all-books',authMiddleware,bookController.getBooksPageBookController)
router.get('/user-books',authMiddleware,bookController.getUserBookController)
router.get('/bought-books',authMiddleware,bookController.getUserBoughtBookController)
router.get('/single-book/:id',authMiddleware,bookController.getSingleBookController)
router.get('/make-payment/:id',authMiddleware,bookController.bookpaymentController)
router.post('/complete-payment',authMiddleware,bookController.completeBookPaymentController)
router.delete('/remove-book/id/:id',authMiddleware,bookController.getRemoveBookController)
router.get('/admin/books',authMiddleware,adminMiddleware,bookController.getAdminBooksController)
router.patch('/admin/books/:id/status',authMiddleware,adminMiddleware,bookController.updateBookStatusController)
router.get('/admin/users',authMiddleware,adminMiddleware,userController.getAdminUsersController)

 router.post('/book-ai',authMiddleware,bookController.generateBookAbstractController)


module.exports=router