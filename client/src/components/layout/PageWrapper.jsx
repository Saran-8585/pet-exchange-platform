export const PageWrapper = ({ children, title, subtitle }) => {
  return (
    <div className="page-wrapper">
      <div className="container">
        {title && <h1 className="page-title">{title}</h1>}
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
};

export default PageWrapper;
