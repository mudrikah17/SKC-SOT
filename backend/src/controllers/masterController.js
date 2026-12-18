import { envelope } from "../utils/response.js";
export function createMasterController(services, kind) {
  const service = services[kind];
  const labels = { products: "produk", customers: "pelanggan", suppliers: "pemasok" };
  const label = labels[kind];
  return {
    list: async (req, res, next) => { try { const result = await service.list(req.user.role, req.query); return res.json(envelope(true, `Daftar ${label}`, result.data, result.meta)); } catch (e) { return next(e); } },
    get: async (req, res, next) => { try { return res.json(envelope(true, `Detail ${label}`, await service.get(req.user.role, req.params.id))); } catch (e) { return next(e); } },
    create: async (req, res, next) => { try { return res.status(201).json(envelope(true, `${label[0].toUpperCase()}${label.slice(1)} dibuat`, await service.create(req.user.role, req.body ?? {}))); } catch (e) { return next(e); } },
    update: async (req, res, next) => { try { return res.json(envelope(true, `${label[0].toUpperCase()}${label.slice(1)} diperbarui`, await service.update(req.user.role, req.params.id, req.body ?? {}))); } catch (e) { return next(e); } },
    archive: async (req, res, next) => { try { return res.json(envelope(true, `${label[0].toUpperCase()}${label.slice(1)} diarsipkan`, await service.archive(req.user.role, req.params.id))); } catch (e) { return next(e); } },
  };
}
