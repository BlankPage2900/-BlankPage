"""Immutable V0 upload pairs. Independent of working files, not an off-site backup."""
import ctypes
import hashlib
import json
import sys


class ArchiveUnavailable(RuntimeError):
    pass


class _Blob(ctypes.Structure):
    _fields_ = [("size", ctypes.c_uint32), ("data", ctypes.c_void_p)]


def _crypt(raw, context, *, decrypt=False):
    if sys.platform != "win32" or not raw:
        raise ArchiveUnavailable("Local archive unavailable")
    try:
        api = ctypes.WinDLL("crypt32", use_last_error=True)
        operation = api.CryptUnprotectData if decrypt else api.CryptProtectData
        pointer = ctypes.POINTER(_Blob)
        operation.argtypes = [pointer, ctypes.c_void_p, pointer, ctypes.c_void_p,
                              ctypes.c_void_p, ctypes.c_uint32, pointer]
        operation.restype = ctypes.c_int
        free = ctypes.WinDLL("kernel32").LocalFree
        free.argtypes = [ctypes.c_void_p]
        free.restype = ctypes.c_void_p
        source = _Blob(len(raw), ctypes.cast(ctypes.c_char_p(raw), ctypes.c_void_p))
        entropy = _Blob(len(context), ctypes.cast(ctypes.c_char_p(context), ctypes.c_void_p))
        output = _Blob()
        # CRYPTPROTECT_UI_FORBIDDEN. No machine-wide flag or interactive prompts.
        if not operation(source, None, entropy, None, None, 1, output):
            raise ArchiveUnavailable("Local archive unavailable")
        try:
            return ctypes.string_at(output.data, output.size)
        finally:
            if decrypt:
                ctypes.memset(output.data, 0, output.size)
            free(output.data)
    except (OSError, AttributeError) as exc:
        raise ArchiveUnavailable("Local archive unavailable") from exc


def _context(scope, kind, digest):
    return json.dumps(["bp08-v1", *scope, kind, digest]).encode()


def encrypted_working(path, dataset):
    # "!" cannot occur in legacy sanitized names.
    return path.name.startswith(dataset + "_!sealed!")


def working_bytes(raw, scope, digest, *, decrypt=False):
    result = _crypt(raw, _context(scope, "working", digest), decrypt=decrypt)
    if decrypt and hashlib.sha256(result).hexdigest() != digest:
        raise ArchiveUnavailable("Working copy not verified")
    return result


def read_pair(db, owner, project, dataset):
    scope = (owner, project, dataset)
    row = db.execute("""SELECT a.original_hash, a.processed_hash, a.original, a.processed
        FROM engineering_archives a JOIN engineering_datasets d USING(dataset_id)
        JOIN engineering_projects p ON p.project_id=d.project_id AND p.owner_user_id=d.owner_user_id
        WHERE d.owner_user_id=? AND d.project_id=? AND d.dataset_id=?
        AND a.owner_user_id=d.owner_user_id AND a.project_id=d.project_id""", scope).fetchone()
    if row is None:
        raise ArchiveUnavailable("Pair not verified")
    result = []
    for kind, digest, sealed in zip(("original", "processed"), row[:2], row[2:]):
        raw = _crypt(sealed, _context(scope, kind, digest), decrypt=True)
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ArchiveUnavailable("Pair not verified")
        result.append(raw)
    return tuple(result)


def preserve(db, owner, project, dataset, original, processed, created):
    scope = (owner, project, dataset)
    hashes = [hashlib.sha256(data).hexdigest() for data in (original, processed)]
    sealed = [_crypt(data, _context(scope, kind, digest))
              for kind, digest, data in zip(("original", "processed"), hashes, (original, processed))]
    db.execute("""INSERT INTO engineering_archives
        (owner_user_id, project_id, dataset_id, original_hash, processed_hash, original, processed, created_at)
        VALUES (?,?,?,?,?,?,?,?)""", (*scope, *hashes, *sealed, created))
    if read_pair(db, *scope) != (original, processed):
        raise ArchiveUnavailable("Pair not verified")

