import { auditPlugin } from "../audit.mjs";
let handler;
auditPlugin({
  middlewares: {
    use(_path, fn) {
      handler = fn;
    },
  },
});
export default function serve(req, res) {
  req.originalUrl = req.url;
  return handler(req, res);
}
