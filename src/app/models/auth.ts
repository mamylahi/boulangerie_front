export class Auth {
  token! : string;
  user!: User;
}

export class Login {
  email! : string;
  password! : string;
}

export class Register {
  name! : string;
  email! : string;
  password!  : string;
  role! : string;
}
export class User {
  id! : number;
  name! : string;
  email! : string;
  password! : string;
  role! : string;
}
