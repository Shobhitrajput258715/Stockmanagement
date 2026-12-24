import { ApiError } from "../utils/error.js";
import { STATUS_CODE } from "../constants/status.code.js";

const errorMiddleware = (err, req, res, next) => {
  if (err.name === 'ZodError') return res.status(422).json({success:false,message:err.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')});
  if (['JsonWebTokenError','TokenExpiredError','NotBeforeError'].includes(err.name)) return res.status(401).json({success:false,message:'Invalid or expired session'});
  if (err.name === 'MulterError') return res.status(400).json({success:false,message:'Invalid upload or file too large'});
  if (err.code === 'P2025') return res.status(404).json({success:false,message:'Record not found'});
  if (['P2002','P2003','P2034'].includes(err.code)) return res.status(409).json({success:false,message:'Record conflict; refresh and retry'});
  console.error('API ERROR:', err.code, err.message, err.meta);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.code,
      message: err.message,
    });
  }

  return res.status(STATUS_CODE.INTERNALERROR).json({
    success: false,
    error: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong",
  });
};

export { errorMiddleware };
