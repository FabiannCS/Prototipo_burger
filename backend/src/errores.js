/* Error con mensaje pensado para mostrarse al usuario tal cual. */
class ErrorUsuario extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

const fallo = (estado, mensaje) => new ErrorUsuario(estado, mensaje);

module.exports = { ErrorUsuario, fallo };
