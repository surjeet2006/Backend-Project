const asyncHandler = (requestHandler) => {
    return (req, res, next) => {
        Promise.resolve(requestHandler(req, res, next))
        .catch((err) => next(err))
    }
}


export {asyncHandler}

/*
 const asyncHandler = (func) => {}
 const asyncHandler = (func) => () => {}
 const asyncHandler = (func) => async () => {} // High Order Function

Higher-Order Function (HOF) is a function that does at least one of the following:
    1. Takes another function as an argument.
    2. Returns another function.

*/

// const asyncHandler = (func) => async (req, res, next) => {
//     try{
//         await func(req, res, next)
//     }
//     catch(err){
//         res.status(err.code || 500).json({
//             success: false,
//             message: err.message
//         })
//     }
// }

