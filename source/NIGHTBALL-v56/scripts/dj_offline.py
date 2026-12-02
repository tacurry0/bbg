"""Fail closed: block network system calls for this process and all its children."""
import ctypes, errno, socket
lib=ctypes.CDLL("libseccomp.so.2", use_errno=True)
lib.seccomp_init.argtypes=[ctypes.c_uint32];lib.seccomp_init.restype=ctypes.c_void_p
lib.seccomp_syscall_resolve_name.argtypes=[ctypes.c_char_p];lib.seccomp_syscall_resolve_name.restype=ctypes.c_int
lib.seccomp_rule_add.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_int,ctypes.c_uint];lib.seccomp_rule_add.restype=ctypes.c_int
lib.seccomp_load.argtypes=[ctypes.c_void_p];lib.seccomp_load.restype=ctypes.c_int
lib.seccomp_release.argtypes=[ctypes.c_void_p]
def isolate():
    ctx=lib.seccomp_init(0x7fff0000)
    if not ctx: raise RuntimeError("seccomp_init failed")
    for name in (b'socket',b'connect',b'sendto',b'sendmsg',b'sendmmsg',b'socketcall',b'io_uring_setup'):
        nr=lib.seccomp_syscall_resolve_name(name)
        if nr>=0 and lib.seccomp_rule_add(ctx,0x00050000|errno.EPERM,nr,0)!=0:
            raise RuntimeError("seccomp_rule_add failed")
    if lib.seccomp_load(ctx)!=0: raise RuntimeError("cannot isolate network")
    lib.seccomp_release(ctx)
    try: socket.socket(socket.AF_INET,socket.SOCK_STREAM)
    except PermissionError: print("Network system calls blocked.",flush=True)
    else: raise RuntimeError("Network isolation failed")
